"""
纯工具函数
"""
import re
from typing import List


# 中文停用词（用于本地 fallback 分词）
_STOP_WORDS = {
    "的", "了", "是", "我", "你", "他", "她", "在", "有", "和",
    "吗", "呢", "啊", "吧", "就", "都", "也", "会", "对", "不",
    "到", "说", "这", "那", "什么", "怎么", "一个", "可以", "没有",
    "如果", "但是", "因为", "所以", "还是", "或者", "虽然", "不过",
    "已经", "正在", "一些", "这个", "那个", "自己", "我们", "他们",
}

def extract_keywords(text: str, max_keywords: int = 5) -> List[str]:
    """
    从文本中提取关键词（标点分割 + 中英文边界分割 + 停用词过滤）

    Args:
        text: 输入文本
        max_keywords: 最多返回几个关键词

    Returns:
        关键词列表
    """
    if not text or not text.strip():
        return []

    # 按标点符号和空格分词
    tokens = re.split(r'[，。！？；：、,.!?;:\s·…—\u201c\u201d\u2018\u2019《》（）()\[\]{}]+', text)
    # 中英文边界二次分割
    expanded = []
    for token in tokens:
        parts = re.split(r'(?<=[a-zA-Z])(?=[\u4e00-\u9fff])|(?<=[\u4e00-\u9fff])(?=[a-zA-Z])', token)
        expanded.extend(parts)
    # 过滤停用词，保留长度 >= 2 的词
    keywords = []
    seen = set()
    for token in expanded:
        token = token.strip()
        if len(token) >= 2 and token not in _STOP_WORDS and token not in seen:
            keywords.append(token)
            seen.add(token)
        if len(keywords) >= max_keywords:
            break
    return keywords
