"""Add auditable judicial review records for advisory briefs.

Revision ID: 0002_judicial_brief_reviews
Revises: 0001_initial_schema
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0002_judicial_brief_reviews"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    if sa.inspect(bind).has_table("judicial_brief_reviews"):
        return
    op.create_table(
        "judicial_brief_reviews",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column(
            "report_id",
            sa.String(length=36),
            sa.ForeignKey("analysis_reports.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "case_id",
            sa.String(length=36),
            sa.ForeignKey("cases.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("judge_id", sa.String(length=36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("decision", sa.String(length=20), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("reviewed_case", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("reviewed_evidence", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("reviewed_both_arguments", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("reviewed_legal_sources", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    bind = op.get_bind()
    if sa.inspect(bind).has_table("judicial_brief_reviews"):
        op.drop_table("judicial_brief_reviews")
