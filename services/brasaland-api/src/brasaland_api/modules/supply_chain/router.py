"""Minimal supply-chain endpoints (suppliers, purchase orders) protected by authentication."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status

from brasaland_api.core.deps import get_current_user, require_manager_or_admin
from brasaland_api.modules.supply_chain.schemas import SupplierCreate, SupplierOut, PurchaseOrderCreate, PurchaseOrderOut
from brasaland_api.modules.users.models import UserRecord

router = APIRouter(prefix="/supply-chain", tags=["supply-chain"])

_SUPPLIERS = [
    {
        "id": "SUP-001",
        "name": "Carnes del Valle",
        "country": "CO",
        "contact_email": "contacto@carnesdelvalle.co",
        "categories": ["carne"],
        "rate_per_unit": 15000.0,
        "currency": "COP",
        "status": "active",
        "notes": "Proveedor de carnes premium",
        "updated_at": datetime.now(timezone.utc),
    },
    {
        "id": "SUP-014",
        "name": "Florida Produce Co.",
        "country": "US",
        "contact_email": "info@floridaproduce.com",
        "categories": ["verduras_y_hortalizas", "bebidas"],
        "rate_per_unit": 12.50,
        "currency": "USD",
        "status": "active",
        "notes": "Distribuidor de productos frescos",
        "updated_at": datetime.now(timezone.utc),
    },
]

_PURCHASE_ORDERS: list[dict] = []


@router.get("/suppliers", response_model=list[SupplierOut])
def list_suppliers(current_user: UserRecord = Depends(get_current_user)) -> list[SupplierOut]:
    return _SUPPLIERS


@router.post("/suppliers", response_model=SupplierOut, status_code=status.HTTP_201_CREATED)
def create_supplier(
    supplier_data: SupplierCreate, 
    current_user: UserRecord = Depends(get_current_user)
) -> SupplierOut:
    # Generate ID: increment from existing IDs
    max_num = 0
    for s in _SUPPLIERS:
        try:
            num = int(s["id"].split("-")[1])
            if num > max_num:
                max_num = num
        except (IndexError, ValueError):
            pass
    
    new_id = f"SUP-{max_num + 1:03d}"
    
    new_supplier = {
        "id": new_id,
        **supplier_data.model_dump(),
        "updated_at": datetime.now(timezone.utc),
    }
    
    _SUPPLIERS.append(new_supplier)
    return new_supplier


@router.put("/suppliers/{supplier_id}", response_model=SupplierOut)
def update_supplier(
    supplier_id: str,
    supplier_data: SupplierCreate,
    current_user: UserRecord = Depends(get_current_user)
) -> SupplierOut:
    for i, s in enumerate(_SUPPLIERS):
        if s["id"] == supplier_id:
            updated_supplier = {
                "id": supplier_id,
                **supplier_data.model_dump(),
                "updated_at": datetime.now(timezone.utc),
            }
            _SUPPLIERS[i] = updated_supplier
            return updated_supplier
    
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found")


@router.delete("/suppliers/{supplier_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_supplier(
    supplier_id: str,
    current_user: UserRecord = Depends(get_current_user)
):
    for i, s in enumerate(_SUPPLIERS):
        if s["id"] == supplier_id:
            _SUPPLIERS.pop(i)
            return
    
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found")


@router.patch("/suppliers/{supplier_id}/status", response_model=SupplierOut)
def update_supplier_status(
    supplier_id: str,
    status_update: dict,
    current_user: UserRecord = Depends(get_current_user)
) -> SupplierOut:
    if "status" not in status_update:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Status field is required")
    
    new_status = status_update["status"]
    if new_status not in ["active", "suspended"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid status value")
    
    for s in _SUPPLIERS:
        if s["id"] == supplier_id:
            s["status"] = new_status
            s["updated_at"] = datetime.now(timezone.utc)
            return s
    
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found")



def create_purchase_order(
    payload: PurchaseOrderCreate, current_user: UserRecord = Depends(require_manager_or_admin)
) -> PurchaseOrderOut:
    order = PurchaseOrderOut(
        id=f"PO-{len(_PURCHASE_ORDERS) + 1:04d}",
        created_at=datetime.now(timezone.utc),
        created_by=str(current_user.id),
        status="pending_approval",
        approved_by=None,
        approved_at=None,
        **payload.model_dump(),
    )
    _PURCHASE_ORDERS.append(order.model_dump())
    return order


@router.post("/purchase-orders/{order_id}/approve", response_model=PurchaseOrderOut)
def approve_purchase_order(
    order_id: str, current_user: UserRecord = Depends(require_manager_or_admin)
) -> PurchaseOrderOut:
    order = next((item for item in _PURCHASE_ORDERS if item["id"] == order_id), None)
    if order is None:
        raise HTTPException(status_code=404, detail="Orden de compra no encontrada.")
    if order["created_by"] == str(current_user.id):
        raise HTTPException(status_code=403, detail="La persona solicitante no puede aprobar su propia orden.")
    if order["status"] != "pending_approval":
        raise HTTPException(status_code=409, detail="La orden ya no está pendiente de aprobación.")

    order["status"] = "approved"
    order["approved_by"] = str(current_user.id)
    order["approved_at"] = datetime.now(timezone.utc)
    return PurchaseOrderOut.model_validate(order)
