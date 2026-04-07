from agents.nodes.router import detect_capture_type

def test_detect_text():
    assert detect_capture_type("Just a random thought") == "text"

def test_detect_url_http():
    assert detect_capture_type("https://example.com/article") == "url"

def test_detect_url_with_text():
    assert detect_capture_type("Check this: https://example.com") == "url"

def test_detect_text_no_url():
    assert detect_capture_type("No links here") == "text"
