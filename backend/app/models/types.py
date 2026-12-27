from datetime import datetime
from decimal import Decimal
from typing import Annotated
from uuid import UUID

from sqlalchemy import DateTime, Numeric, text
from sqlalchemy.orm import mapped_column

UuidPk = Annotated[UUID, mapped_column(primary_key=True, server_default=text("gen_random_uuid()"))]
Money = Annotated[Decimal, mapped_column(Numeric(10, 2))]
Timestamp = Annotated[datetime, mapped_column(DateTime(timezone=True))]
CreatedAt = Annotated[datetime, mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)]
