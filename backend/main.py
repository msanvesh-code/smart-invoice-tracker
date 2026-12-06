from typing import Literal
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.database import get_connection, init_db 

app = FastAPI(title="Smart Invoice Tracker API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup():
    init_db()


class InvoiceCreate(BaseModel):
    client_name: str = Field(..., min_length=1)
    project_title: str = Field(..., min_length=1)
    amount: float = Field(..., gt=0)
    due_date: str
    status: Literal["Pending","Paid","Overdue"]="Pending"

class StatusUpdate(BaseModel):
    status: Literal["Pending","Paid","Overdue"]

@app.get("/health")
def health_check():
    return {"status":"ok"} 

@app.get("/invoices")
def list_invoices():
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM invoices ORDER BY id DESC").fetchall()
        return [dict(row) for row in rows]

@app.post("/invoices", status_code=201)
def create_invoice(invoice: InvoiceCreate):
    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO invoices (client_name,project_title,amount,due_date,status)
            VALUES(?, ?, ?, ?, ?)
            """,
            (
                invoice.client_name,
                invoice.project_title,
                invoice.amount,
                invoice.due_date,
                invoice.status,
            ),
        )
        conn.commit()
        new_id = cursor.lastrowid
        row = conn.execute("SELECT * FROM invoices WHERE id = ?", (new_id,)).fetchone()
        return dict(row)
@app.patch("/invoices/{invoice_id}")
def update_invoice_status(invoice_id: int,payload: StatusUpdate):
    with get_connection() as conn:
        cursor = conn.execute(
            "UPDATE invoices SET status = ? WHERE id = ?",
            (payload.status, invoice_id),
        )
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Invoice Not Found")
        row = conn.execute("SELECT * FROM invoices WHERE id = ?", (invoice_id,)).fetchone()
        return dict(row)

@app.delete("/invoices/{invoice_id}")
def delete_invoice(invoice_id: int):
    with get_connection() as conn:
        cursor = conn.execute("DELETE FROM invoices WHERE id = ?", (invoice_id,))
        conn.commit()
        if cursor.rowcount == 0:
           raise HTTPException(status_code=404,detail="Invoice Not Found")
        return {"deleted_id": invoice_id}