from pydantic import BaseModel
from enum import Enum


class CaptureType(str, Enum):
    text = "text"
    url = "url"
    voice = "voice"
    image = "image"


class CaptureCategory(str, Enum):
    note = "note"
    reference = "reference"
    reflection = "reflection"
    uncategorized = "uncategorized"


class CaptureStatus(str, Enum):
    pending = "pending"
    processing = "processing"
    ready = "ready"
    error = "error"


class ConnectionType(str, Enum):
    semantic = "semantic"
    structural = "structural"
    extends = "extends"
    contradicts = "contradicts"
    instances_of = "instances_of"
    parallel = "parallel"


class ConnectionStatus(str, Enum):
    pending = "pending"
    committed = "committed"
    dismissed = "dismissed"


class SynthesisStatus(str, Enum):
    pending = "pending"
    committed = "committed"
    dismissed = "dismissed"


class ProfileResponse(BaseModel):
    id: str
    craft: str
    niche: str | None = None
    current_focus: str | None = None
    open_questions: list[str] = []


class ProfileUpdate(BaseModel):
    craft: str | None = None
    niche: str | None = None
    current_focus: str | None = None
    open_questions: list[str] | None = None


class CaptureCreate(BaseModel):
    raw_content: str
    type: CaptureType = CaptureType.text


class CaptureCreateResponse(BaseModel):
    id: str
    status: CaptureStatus


class FeedItem(BaseModel):
    type: str
    data: dict
    sort_key: str


class FeedResponse(BaseModel):
    items: list[FeedItem]
    next_cursor: str | None = None
    has_more: bool = False


class ConnectionResponse(BaseModel):
    id: str
    user_id: str
    source_capture_id: str
    target_capture_id: str
    connection_type: ConnectionType
    reasoning: str
    strength: float
    status: ConnectionStatus
    created_at: str
    resolved_at: str | None = None


class SynthesisResponse(BaseModel):
    id: str
    user_id: str
    type: str
    content: str
    source_capture_ids: list[str] = []
    status: SynthesisStatus
    created_at: str


class ChatSessionCreate(BaseModel):
    title: str | None = None


class ChatSessionResponse(BaseModel):
    id: str
    user_id: str
    title: str | None = None
    created_at: str
    updated_at: str


class ChatMessageSend(BaseModel):
    content: str
    context_capture_ids: list[str] = []


class ChatMessageResponse(BaseModel):
    id: str
    session_id: str
    role: str
    content: str
    context_capture_ids: list[str] = []
    created_at: str


class SearchResult(BaseModel):
    id: str
    title: str | None = None
    processed_content: str | None = None
    similarity: float
    type: str


class SearchResponse(BaseModel):
    results: list[SearchResult]
    query: str
    count: int


class BridgeRequest(BaseModel):
    capture_id: str


class JobResponse(BaseModel):
    id: str
    user_id: str
    capture_id: str | None = None
    type: str
    status: str
    error_message: str | None = None
    metadata: dict | None = None
    created_at: str
    completed_at: str | None = None
