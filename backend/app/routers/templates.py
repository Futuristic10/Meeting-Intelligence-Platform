from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select
from datetime import datetime, timezone
import uuid

from app.db.engine import get_session
from app.models.template import MomTemplate
from app.schemas.template import TemplateCreate, TemplateUpdate, TemplateRead

from app.core.dependencies import get_current_user

router = APIRouter(dependencies=[Depends(get_current_user)])

@router.post("", response_model=TemplateRead)
async def create_template(
    template_in: TemplateCreate,
    session: AsyncSession = Depends(get_session)
):
    template = MomTemplate(
        id=str(uuid.uuid4()),
        name=template_in.name,
        category=template_in.category,
        structure=template_in.structure,
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    session.add(template)
    await session.commit()
    await session.refresh(template)
    return template

@router.get("", response_model=list[TemplateRead])
async def list_templates(session: AsyncSession = Depends(get_session)):
    statement = select(MomTemplate).order_by(MomTemplate.created_at.desc())
    result = await session.execute(statement)
    return result.scalars().all()

@router.get("/{template_id}", response_model=TemplateRead)
async def get_template(template_id: str, session: AsyncSession = Depends(get_session)):
    template = await session.get(MomTemplate, template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template

@router.put("/{template_id}", response_model=TemplateRead)
async def update_template(
    template_id: str,
    template_in: TemplateUpdate,
    session: AsyncSession = Depends(get_session)
):
    template = await session.get(MomTemplate, template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
        
    update_data = template_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(template, key, value)
        
    template.updated_at = datetime.now(timezone.utc)
    session.add(template)
    await session.commit()
    await session.refresh(template)
    return template

@router.delete("/{template_id}")
async def delete_template(template_id: str, session: AsyncSession = Depends(get_session)):
    template = await session.get(MomTemplate, template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
        
    await session.delete(template)
    await session.commit()
    return {"status": "success"}
