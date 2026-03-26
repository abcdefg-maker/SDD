"""split avatar_profile into avatar_creation and avatar_profile

Revision ID: a1b2c3d4e5f7
Revises: b1a2c3d4e5f6
Create Date: 2026-03-03

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f7'
down_revision: Union[str, None] = 'b1a2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. 创建 avatar_creation 表
    op.create_table(
        'avatar_creation',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('user_id', sa.String(64), nullable=False, comment='用户 ID'),
        sa.Column('role_id', sa.String(64), nullable=False, comment='角色唯一标识（UUID）'),
        sa.Column('version', sa.String(16), server_default='V1.0', comment='版本号'),
        sa.Column('description', sa.Text(), nullable=True, comment='用户输入的描述'),
        sa.Column('status', sa.String(16), server_default='pending', comment='状态: pending/generating/completed/failed'),
        sa.Column('created_at', sa.DateTime(), nullable=True, comment='创建时间'),
        sa.Column('updated_at', sa.DateTime(), nullable=True, comment='更新时间'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('role_id'),
    )
    op.create_index('ix_avatar_creation_user_id', 'avatar_creation', ['user_id'])

    # 2. 从旧 avatar_profile 迁移数据到 avatar_creation
    op.execute("""
        INSERT INTO avatar_creation (user_id, role_id, version, description, status, created_at, updated_at)
        SELECT user_id, role_id, version, description, status, created_at, updated_at
        FROM avatar_profile
    """)

    # 3. 创建 avatar_profile_new 表（仅画像字段 + role_id FK）
    op.create_table(
        'avatar_profile_new',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('role_id', sa.String(64), nullable=False, comment='角色唯一标识（关联 avatar_creation）'),
        sa.Column('name', sa.String(64), nullable=True, comment='姓名'),
        sa.Column('gender', sa.String(8), nullable=True, comment='性别'),
        sa.Column('birthdate', sa.Date(), nullable=True, comment='出生日期'),
        sa.Column('country', sa.String(8), nullable=True, comment='国家'),
        sa.Column('address', sa.String(128), nullable=True, comment='地址'),
        sa.Column('language', sa.String(64), nullable=True, comment='语言'),
        sa.Column('education', sa.String(64), nullable=True, comment='教育背景'),
        sa.Column('occupation', sa.String(128), nullable=True, comment='职业'),
        sa.Column('big_five', sa.JSON(), nullable=True, comment='大五人格'),
        sa.Column('schwartz_values', sa.JSON(), nullable=True, comment='Schwartz价值观'),
        sa.Column('core_values', sa.Text(), nullable=True, comment='核心价值观'),
        sa.Column('interests', sa.Text(), nullable=True, comment='兴趣爱好'),
        sa.Column('speaking_style', sa.Text(), nullable=True, comment='说话风格描述'),
        sa.Column('catchphrases', sa.Text(), nullable=True, comment='口头禅'),
        sa.Column('example_dialogues', sa.JSON(), nullable=True, comment='对话示例'),
        sa.Column('avatar_url', sa.String(256), nullable=True, comment='头像 URL 相对路径'),
        sa.Column('created_at', sa.DateTime(), nullable=True, comment='创建时间'),
        sa.Column('updated_at', sa.DateTime(), nullable=True, comment='更新时间'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('role_id'),
    )

    # 4. 从旧 avatar_profile 迁移画像数据（仅 completed 记录）
    op.execute("""
        INSERT INTO avatar_profile_new (role_id, name, gender, birthdate, country, address, language,
            education, occupation, big_five, schwartz_values, core_values, interests,
            speaking_style, catchphrases, example_dialogues, avatar_url, created_at, updated_at)
        SELECT role_id, name, gender, birthdate, country, address, language,
            education, occupation, big_five, schwartz_values, core_values, interests,
            speaking_style, catchphrases, example_dialogues, avatar_url, created_at, updated_at
        FROM avatar_profile
        WHERE status = 'completed'
    """)

    # 5. 删除旧表，重命名新表
    op.drop_table('avatar_profile')
    op.rename_table('avatar_profile_new', 'avatar_profile')


def downgrade() -> None:
    # 1. 创建旧格式 avatar_profile 表
    op.create_table(
        'avatar_profile_old',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('user_id', sa.String(64), nullable=False, comment='用户 ID'),
        sa.Column('role_id', sa.String(64), nullable=False, comment='角色唯一标识'),
        sa.Column('version', sa.String(16), server_default='V1.0', comment='版本号'),
        sa.Column('name', sa.String(64), nullable=True),
        sa.Column('gender', sa.String(8), nullable=True),
        sa.Column('birthdate', sa.Date(), nullable=True),
        sa.Column('country', sa.String(8), nullable=True),
        sa.Column('address', sa.String(128), nullable=True),
        sa.Column('language', sa.String(64), nullable=True),
        sa.Column('education', sa.String(64), nullable=True),
        sa.Column('occupation', sa.String(128), nullable=True),
        sa.Column('big_five', sa.JSON(), nullable=True),
        sa.Column('schwartz_values', sa.JSON(), nullable=True),
        sa.Column('core_values', sa.Text(), nullable=True),
        sa.Column('interests', sa.Text(), nullable=True),
        sa.Column('speaking_style', sa.Text(), nullable=True),
        sa.Column('catchphrases', sa.Text(), nullable=True),
        sa.Column('example_dialogues', sa.JSON(), nullable=True),
        sa.Column('avatar_url', sa.String(256), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('status', sa.String(16), server_default='pending'),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('role_id', 'version', name='uq_role_version'),
    )

    # 2. 合并 avatar_creation + avatar_profile 数据回旧表
    op.execute("""
        INSERT INTO avatar_profile_old (user_id, role_id, version, description, status,
            name, gender, birthdate, country, address, language, education, occupation,
            big_five, schwartz_values, core_values, interests,
            speaking_style, catchphrases, example_dialogues, avatar_url,
            created_at, updated_at)
        SELECT c.user_id, c.role_id, c.version, c.description, c.status,
            p.name, p.gender, p.birthdate, p.country, p.address, p.language, p.education, p.occupation,
            p.big_five, p.schwartz_values, p.core_values, p.interests,
            p.speaking_style, p.catchphrases, p.example_dialogues, p.avatar_url,
            c.created_at, c.updated_at
        FROM avatar_creation c
        LEFT JOIN avatar_profile p ON c.role_id = p.role_id
    """)

    # 3. 删除新表，重命名
    op.drop_table('avatar_profile')
    op.drop_table('avatar_creation')
    op.rename_table('avatar_profile_old', 'avatar_profile')
