from pydantic import BaseModel, field_validator

SOURCE_TYPES = ("user", "ai_generated", "external")
CONTENT_TYPES = ("note", "reflection", "insight", "question", "reference", "framework", "synthesis")
CAPTURE_STATUSES = ("staged", "active", "archived")
JOB_TYPES = (
    "concept_extraction", "structural_extraction", "connection_detection",
    "coherence_synthesis", "community_detection", "temporal_pattern_detection",
    "style_model_update", "graph_snapshot", "illuminating_encounter", "deduplication",
)
JOB_STATUSES = ("queued", "running", "complete", "failed")


class CraftCreate(BaseModel):
    name: str
    niche: str | None = None
    current_focus: str | None = None
    open_questions: list[str] = []
    domain_context: str | None = None


class CraftResponse(BaseModel):
    id: str
    user_id: str
    name: str
    niche: str | None = None
    current_focus: str | None = None
    open_questions: list[str] = []
    domain_context: str | None = None
    created_at: str
    updated_at: str


class CaptureCreate(BaseModel):
    raw_content: str
    craft_id: str
    source_type: str = "user"
    content_type: str | None = None
    source_url: str | None = None

    @field_validator("source_type")
    @classmethod
    def validate_source_type(cls, v: str) -> str:
        if v not in SOURCE_TYPES:
            raise ValueError(f"source_type must be one of {SOURCE_TYPES}")
        return v

    @field_validator("content_type")
    @classmethod
    def validate_content_type(cls, v: str | None) -> str | None:
        if v is not None and v not in CONTENT_TYPES:
            raise ValueError(f"content_type must be one of {CONTENT_TYPES}")
        return v


class CaptureCreateResponse(BaseModel):
    id: str
    status: str


class CaptureUpdate(BaseModel):
    content_type: str | None = None
    status: str | None = None

    @field_validator("content_type")
    @classmethod
    def validate_content_type(cls, v: str | None) -> str | None:
        if v is not None and v not in CONTENT_TYPES:
            raise ValueError(f"content_type must be one of {CONTENT_TYPES}")
        return v

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str | None) -> str | None:
        if v is not None and v not in CAPTURE_STATUSES:
            raise ValueError(f"status must be one of {CAPTURE_STATUSES}")
        return v


class CaptureResponse(BaseModel):
    id: str
    craft_id: str
    raw_content: str
    processed_content: str | None = None
    title: str | None = None
    source_url: str | None = None
    source_type: str
    content_type: str
    content_type_confidence: float | None = None
    committed: bool
    status: str
    engagement_score: float
    access_count: int
    last_accessed_at: str | None = None
    created_at: str
    updated_at: str | None = None


class CaptureFeedItem(BaseModel):
    id: str
    title: str | None = None
    raw_content: str
    processed_content: str | None = None
    content_type: str
    content_type_confidence: float | None = None
    source_type: str
    committed: bool
    status: str
    engagement_score: float
    created_at: str


class FeedResponse(BaseModel):
    items: list[CaptureFeedItem]
    next_cursor: str | None = None
    has_more: bool = False


class JobResponse(BaseModel):
    id: str
    craft_id: str
    job_type: str
    status: str
    input_capture_ids: list[str] = []
    output_capture_id: str | None = None
    error_message: str | None = None
    started_at: str | None = None
    completed_at: str | None = None
    created_at: str
