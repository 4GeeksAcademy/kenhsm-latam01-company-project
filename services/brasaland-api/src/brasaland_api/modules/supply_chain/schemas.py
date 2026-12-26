"""Request and response schemas for supply-chain endpoints."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class SupplierCreate(BaseModel):
    name: str
    country: str
    contact_email: str | None = None
    categories: list[str] = []
    rate_per_unit: float = 0.0
    currency: str = "USD"
    status: Literal["active", "suspended"] = "active"
    notes: str | None = None


class SupplierOut(BaseModel):
    id: str
    name: str
    country: str
    contact_email: str | None = None
    categories: list[str] = []
    rate_per_unit: float = 0.0
    currency: str = "USD"
    status: Literal["active", "suspended"] = "active"
    notes: str | None = None
    updated_at: datetime | None = None


class PurchaseOrderCreate(BaseModel):
    supplier_id: str
    location_id: str
    items: dict[str, float]


class PurchaseOrderOut(PurchaseOrderCreate):
    id: str
    created_at: datetime
    created_by: str
    status: Literal["pending_approval", "approved"]
    approved_by: str | None
    approved_at: datetime | None