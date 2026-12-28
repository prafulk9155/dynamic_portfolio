"""Runs the code inside template.yaml against a fake AWS and a fake Gmail."""
import json
import smtplib
import types
from pathlib import Path

import boto3
import pytest
import yaml
from moto import mock_aws


class Loader(yaml.SafeLoader):
    pass


Loader.add_multi_constructor("!", lambda loader, suffix, node: None)
TEMPLATE = yaml.load((Path(__file__).parent / "template.yaml").read_text(), Loader)["Resources"]
SITE = "https://prafulstack.online"
FORM = {"name": "Asha", "email": "asha@example.com", "subject": "Hello", "message": "Line 1\nनमस्ते", "website": ""}


class Gmail:
    sent, error = [], None

    def __init__(self, host, port, **_):
        assert (host, port) == ("smtp.gmail.com", 465)

    def __enter__(self):
        return self

    def __exit__(self, *_):
        pass

    def login(self, user, password):
        assert (user, password) == ("me@gmail.com", "abcdefghijklmnop")

    def send_message(self, mail):
        if Gmail.error:
            raise Gmail.error
        mail.as_bytes()
        Gmail.sent.append(mail)


@pytest.fixture
def fn(monkeypatch):
    env = {"SENDER": "me@gmail.com", "RECIPIENT": "owner@example.com", "PASSWORD": "/p", "DAILY": "4", "HOURLY": "2", "ORIGINS": SITE,
           "TABLE": "state", "AWS_DEFAULT_REGION": "ap-south-1", "AWS_ACCESS_KEY_ID": "x", "AWS_SECRET_ACCESS_KEY": "x"}
    for k, v in env.items():
        monkeypatch.setenv(k, v)
    monkeypatch.setattr(smtplib, "SMTP_SSL", Gmail)
    Gmail.sent, Gmail.error = [], None
    with mock_aws():
        spec = TEMPLATE["State"]["Properties"]
        boto3.client("dynamodb").create_table(TableName="state", **{k: spec[k] for k in ("AttributeDefinitions", "KeySchema", "ProvisionedThroughput")})
        boto3.client("ssm").put_parameter(Name="/p", Type="SecureString", Value="abcd efgh ijkl mnop")
        module = types.ModuleType("index")
        exec(TEMPLATE["Contact"]["Properties"]["Code"]["ZipFile"], module.__dict__)
        yield module


def call(fn, body=FORM, origin=SITE, ip="1.1.1.1", method="POST"):
    event = {"headers": {"origin": origin}, "requestContext": {"http": {"method": method, "sourceIp": ip}},
             "body": body if isinstance(body, str) else json.dumps(body)}
    return fn.handler(event, None)["statusCode"]


def test_sends_to_the_owner_and_replies_go_to_the_visitor(fn):
    assert call(fn) == 200
    [mail] = Gmail.sent
    assert (mail["To"], mail["Reply-To"], mail["Subject"]) == ("owner@example.com", "asha@example.com", "[Portfolio] Hello")
    assert "नमस्ते" in mail.get_content()


def test_header_injection_is_flattened(fn):
    assert call(fn, FORM | {"subject": "Hi\r\nBcc: x@y.z"}) == 200
    assert Gmail.sent[0]["Bcc"] is None
    assert call(fn, FORM | {"email": "a@b.co\nBcc: x@y.z"}) == 422


def test_refuses_bad_calls(fn):
    assert call(fn, method="GET") == 405
    assert call(fn, origin="https://evil.example") == call(fn, origin=None) == 403
    for bad in ("", "[]", "null", {}, FORM | {"email": "nope"}, FORM | {"message": " "}, FORM | {"message": "x" * 5001}, FORM | {"name": 5}):
        assert call(fn, bad) == 422, bad
    assert call(fn, FORM | {"website": "spam"}) == 200
    assert not Gmail.sent


def test_limits(fn):
    assert [call(fn) for _ in range(3)] == [200, 200, 429]
    assert [call(fn, ip="2.2.2.2"), call(fn, ip="3.3.3.3"), call(fn, ip="4.4.4.4")] == [200, 200, 429]


def test_a_mail_failure_is_reported(fn):
    Gmail.error = smtplib.SMTPAuthenticationError(535, b"bad")
    assert call(fn) == 502
