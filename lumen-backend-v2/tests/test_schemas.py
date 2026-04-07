from models.schemas import CaptureCreate, CaptureType, ProfileUpdate, ChatMessageSend, BridgeRequest

def test_capture_create_defaults():
    c = CaptureCreate(raw_content="hello world")
    assert c.type == CaptureType.text

def test_capture_create_url():
    c = CaptureCreate(raw_content="https://example.com", type="url")
    assert c.type == CaptureType.url

def test_profile_update_partial():
    p = ProfileUpdate(craft="design")
    assert p.craft == "design"
    assert p.niche is None

def test_chat_message_send():
    m = ChatMessageSend(content="hello", context_capture_ids=["abc"])
    assert m.content == "hello"

def test_bridge_request():
    b = BridgeRequest(capture_id="some-uuid")
    assert b.capture_id == "some-uuid"
