"""
常用的 openai 的api接口调用
文档：https://platform.openai.com/docs/overview
异步调用文档：
模型列表：https://platform.openai.com/docs/models
模型定价：https://openai.com/api/pricing/
"""
import os
import time
import json
import base64
import asyncio
import requests
import traceback
from pathlib import Path
from typing import Any, Optional

import openai
from openai import OpenAI, AsyncOpenAI

PROJECT_ID = os.environ.get("OPENAI_PROJECT_ID", "")
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")


def encode_image(image_path):
    with open(image_path, "rb") as image_file:
        return base64.b64encode(image_file.read()).decode('utf-8')


def get_current_weather(location, unit="fahrenheit"):
    """Get the current weather in a given location"""
    if "tokyo" in location.lower():
        return json.dumps({"location": "Tokyo", "temperature": "10", "unit": unit})
    elif "san francisco" in location.lower():
        return json.dumps({"location": "San Francisco", "temperature": "72", "unit": unit})
    elif "paris" in location.lower():
        return json.dumps({"location": "Paris", "temperature": "22", "unit": unit})
    else:
        return json.dumps({"location": location, "temperature": "unknown"})

import re

def _strip_code_fences(text: str) -> str:
    # remove ```json ... ``` or ``` ... ```
    text = text.strip()
    text = re.sub(r"^\s*```(?:json)?\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\s*```\s*$", "", text)
    return text.strip()


def _extract_first_json_block(text: str) -> Optional[str]:
    """
    Extract first valid-looking JSON object/array block by bracket matching.
    Works even if model adds pre/post text.
    """
    s = _strip_code_fences(text)

    # Find first '{' or '['
    start_candidates = [(s.find("{"), "{"), (s.find("["), "[")]
    start_candidates = [(i, ch) for i, ch in start_candidates if i != -1]
    if not start_candidates:
        return None
    start_idx, start_ch = min(start_candidates, key=lambda x: x[0])
    end_ch = "}" if start_ch == "{" else "]"

    depth = 0
    in_str = False
    esc = False
    for i in range(start_idx, len(s)):
        c = s[i]
        if in_str:
            if esc:
                esc = False
            elif c == "\\":
                esc = True
            elif c == '"':
                in_str = False
            continue
        else:
            if c == '"':
                in_str = True
                continue
            if c == start_ch:
                depth += 1
            elif c == end_ch:
                depth -= 1
                if depth == 0:
                    return s[start_idx : i + 1]
    return None


def safe_json_loads(raw: str) -> Any:
    """
    Robust JSON parse for LLM outputs:
    - strips code fences
    - extracts first JSON block if extra text exists
    """
    cleaned = _strip_code_fences(raw)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        block = _extract_first_json_block(cleaned)
        if block is None:
            raise
        return json.loads(block)





def _json_fix_prompt(original_prompt: str, bad_output: str) -> str:
    bad_snip = bad_output.strip()
    if len(bad_snip) > 1800:
        bad_snip = bad_snip[:1800] + "…(truncated)"
    return f"""
你上一条输出不是严格JSON。请你“只修复格式为严格JSON”，不要改写任何内容含义、不要补充新设定。
要求：
- 只输出JSON本体（不加markdown、不加解释、不加前后缀文字）
- 字符串中的换行请用 \\n 转义
- 不要尾随逗号

【原始任务提示】：
{original_prompt}

【你上一条错误输出】：
{bad_snip}
""".strip()



class ChatGPT():
    """
    ChatGPT 相关操作
    注意：GPT模块接口 600s 超时；
    """

    def __init__(self, project_id: str = PROJECT_ID,  api_key: str = OPENAI_API_KEY):
        self.client = OpenAI(project=project_id, api_key=api_key)  # Defaults to os.environ.get("OPENAI_API_KEY")

    def compute_cost(self, model: str, prompt_tokens: int, completion_tokens: int = 0):
        """
        计算使用模型的成本
        """
        if model in ("gpt-4o-2024-05-13",):
            cost = (prompt_tokens * 5 + completion_tokens * 15) / 1000000
        elif model in ("gpt-4o", "gpt-4o-2024-08-06", "gpt-4o-2024-11-20"):
            cost = (prompt_tokens * 2.5 + completion_tokens * 10) / 1000000
        elif model in ("gpt-4o-mini", "gpt-4o-mini-2024-07-18"):
            cost = (prompt_tokens * 0.15 + completion_tokens * 0.6) / 1000000
        elif model in ("text-embedding-3-small",):
            cost = (prompt_tokens * 0.02) / 1000000
        elif model in ("text-embedding-3-large",):
            cost = (prompt_tokens * 0.13) / 1000000
        elif model in ("ada v2",):
            cost = (prompt_tokens * 0.1) / 1000000
        else:
            raise ValueError(f"model: {model} not in the cost list")
        return cost

    def list_chatgpt_model(self):
        model_list = openai.Model.list()
        print(f'--> openai.Model.list(): {model_list}')

    def get_completion(self, prompt: str, model: str = "gpt-5.2") -> str:
        """
        使用 Completion 接口
        """
        resp = self.client.responses.create(
            model=model,
            input=prompt
        )
        return resp.output_text

    def llm_json(self, prompt: str, model: str, retries: int = 2) -> Any:
        """
        Call LLM and parse JSON robustly.
        If parsing fails, ask LLM to fix format (no content changes).
        """
        last_raw = ""
        for attempt in range(retries + 1):
            raw = self.get_completion(prompt if attempt == 0 else _json_fix_prompt(prompt, last_raw), model=model)
            last_raw = raw
            try:
                return safe_json_loads(raw)
            except json.JSONDecodeError:
                if attempt >= retries:
                    # Re-raise with context
                    raise json.JSONDecodeError(
                        f"LLM output is not valid JSON after {retries + 1} tries.\nRaw:\n{raw[:2000]}",
                        raw,
                        0,
                    )
        return None

    def get_completions(self, message_list: list, model: str = 'gpt-4o', temperature: float = 0.7):
        response = self.client.chat.completions.create(

            model=model,
            messages=message_list,
            temperature=temperature,  # 默认值 0.7，可以在 0 到 2 之间调整，值越接近 0，模型生成的文本越确定性。值越接近 1，模型生成的文本越随机。
            # max_tokens = 100,  # 限制输出的最多token数，超出的会截断。
            # stop = '谢谢',  # 模型在遇到这些字符串时会停止生成
            # response_format={"type": "json_object"},  # 启用 JSON 模式, 支持：gpt-4o 、 gpt-4-turbo 或 gpt-3.5-turbo 模型。需要在prompt中指示模型生成生成 JSON格式，
            # 如果字符串 "JSON" 没有出现在prompt中的某个地方，API 将抛出错误。
            # 如果 finish_reason 是 length ，则模型返回的消息中的 JSON 可能是部分的（即被截断），这表明生成超过了 max_tokens 或对话超过了令牌限制。为了防止这种情况，在解析响应之前检查 finish_reason 。
            # JSON 模式不能保证输出内容符合要求，只能在格式上保证它是有效的并且解析没有错误。

        )
        return response.choices[0].message.content, response.usage

    def get_json_completions(self, message_list: list, model: str = 'gpt-4o-mini', temperature: float = 0):
        """
        如果字符串 "JSON" 没有出现在prompt中的某个地方，API 将抛出错误。
        JSON 模式不能保证输出内容符合要求，只能在格式上保证它是有效的并且解析没有错误。
        """
        response = self.client.chat.completions.create(
            model=model,
            messages=message_list,
            temperature=temperature,  # 默认值 0.7，可以在 0 到 2 之间调整，值越接近 0，模型生成的文本越确定性。值越接近 1，模型生成的文本越随机。
            response_format={"type": "json_object"},  # 启用 JSON 模式
        )
        return response.choices[0].message.content, response.usage

    def ask_gpt_by_stream(self, message_list: list, model: str = 'gpt-3.5-turbo', temperature: float = 0.7):
        """
        使用流式调用
        经过简单测试，流式调用第一字的速度快很多，在1-2s左右，整体完成速度，甚至比非流式调用还要快1s-3s左右；
        """
        start_time = time.time()
        resp = self.client.chat.completions.create(
            model=model,
            messages=message_list,
            stream=True,
        )

        for chunk in resp:
            if chunk.choices[0].delta.content is not None:
                text = chunk.choices[0].delta.content
                # yield f"data:{text}\n\n"
                yield text

    def get_vision_completion(self, system_prompt: str, prompt: str, image_url: str, model: str = "gpt-4o",
                              temperature=0.7):
        """
        对于长时间运行的对话，我们建议通过 URL 而不是 base64 传递图像。
        还可以通过提前将图像尺寸缩小到小于预期的最大尺寸来改善模型的延迟。
        对于低分辨率模式，我们预计图像尺寸为 512 像素 x 512 像素。对于高分辨率模式，图像的短边应小于 768 像素，长边应小于 2,000 像素。

        该模型最擅长回答有关图像中存在的事物的一般问题。
        尚未优化以回答有关图像中某些物体位置的详细问题。
        """

        response = self.client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": system_prompt},
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": prompt
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": image_url,
                                "detail": "high"
                                # 默认：auto， 可选：low 、 high 或 auto。auto: 查看图像输入大小并决定是否应使用 low 或 high 设置. low: 低分辨率, high: 启用“高分辨率”模式，该模式首先允许模型先查看低分辨率图像（使用 85 个标记），然后为每个 512px x 512px 的图块创建详细的裁剪图（使用 170 个标记）。
                            },
                        },  # 可以传多组图片
                    ],
                }
            ],
            temperature=temperature,
            # max_tokens=300,

        )

        # print(response)
        # print(response.choices[0].message.content)
        # print(response.choices[0].message.attachments)
        # print(response.choices[0].message.attachments[0].type)

        return response.choices[0].message.content

    def get_vision_completion_by_path(self, system_prompt: str, prompt: str, image_path: str, model: str = "gpt-4o",
                                      temperature=0.7):
        """
        对于长时间运行的对话，我们建议通过 URL 而不是 base64 传递图像。
        还可以通过提前将图像尺寸缩小到小于预期的最大尺寸来改善模型的延迟。
        对于低分辨率模式，我们预计图像尺寸为 512 像素 x 512 像素。对于高分辨率模式，图像的短边应小于 768 像素，长边应小于 2,000 像素。

        该模型最擅长回答有关图像中存在的事物的一般问题。
        尚未优化以回答有关图像中某些物体位置的详细问题。
        """
        base64_image = encode_image(image_path)

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {OPENAI_API_KEY}"
        }

        payload = {
            "model": "gpt-4o",
            "messages": [
                {
                    "role": "system",
                    "content": system_prompt
                },
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": prompt
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:image/jpeg;base64,{base64_image}"
                            }
                        }
                    ]
                }
            ],
            "max_tokens": 300
        }

        resp = requests.post("https://api.openai.com/v1/chat/completions", headers=headers, json=payload)

        print(resp.json())
        # TODO: 需要再次确认返回的数据结构，然后解析返回结果

    def gen_image(self, prompt: str, model="dall-e-3", size="1024x1024", quality="standard", n=1):

        response = self.client.images.generate(
            model="dall-e-3",  # Defaults to dall-e-2
            prompt=prompt,
            size="1024x1024",
            # 图像尺寸， Defaults to 1024x1024。对于 dall-e-2 ，必须是 256x256 、 512x512 或 1024x1024 之一。对于 dall-e-3 模型，必须是 1024x1024 、 1792x1024 或 1024x1792 之一。
            quality="standard",  # 图像生成的质量。Defaults to standard， hd 创建具有更精细细节和更高一致性的图像。此参数仅支持 dall-e-3 。
            n=1,  # 生成图像的数量。必须在 1 到 10 之间。对于 dall-e-3 ，仅支持 n=1 。
            response_format="url",  # 生成的图像返回的格式, Defaults to url。必须是 url 或 b64_json 之一。图像生成后，URL 仅在 60 分钟内有效。
            style="natural",
            # 生成图像的风格。Defaults to vivid 。必须是 vivid 或 natural 之一。 Vivid 会使模型倾向于生成超现实和戏剧性的图像。Natural 会使模型生成更自然、看起来不那么超现实的图像。此参数仅支持 dall-e-3 。
        )
        print(response)
        image_url = response.data[0].url
        return image_url

    def text_to_speech(self, text: str, model="tts-1", voice="alloy"):
        """
        文本转语音，保存为本地的音频文件
        """
        speech_file_path = Path(__file__).parent / "speech_alloy.mp3"  # 音频文件保存到执行文件的同级目录
        # 默认的响应格式是“mp3”，但也有其他格式，如“opus”、“aac”、“flac”和“pcm”。
        # Opus：用于互联网流媒体和通信，低延迟。
        # AAC：用于数字音频压缩，YouTube、Android、iOS 首选。
        # FLAC：用于无损音频压缩，受到音频爱好者的青睐用于存档。
        # WAV：未压缩的 WAV 音频，适用于低延迟应用，以避免解码开销。
        # PCM：类似于 WAV，但包含 24kHz（16 位有符号，低端）原始样本，没有头部。

        response = self.client.audio.speech.create(
            model="tts-1-hd",  # tts-1 模型提供最低的延迟, 但质量低于 tts-1-hd 模型,在某些情况下，音频可能没有明显的差异
            voice="alloy",
            # 中文测试感觉alloy效果最好。 女生：alloy、fable、nova、shimmer  男生：echo、onyx。 声音试听：https://platform.openai.com/docs/guides/text-to-speech
            input=text
        )

        response.stream_to_file(speech_file_path)  # 报错可以忽略

    def speech_to_text(self, audio_path: str, model="whisper-1"):
        """
        语音转文本
        """
        audio_file = open(audio_path, "rb")
        transcription = self.client.audio.transcriptions.create(
            model="whisper-1",
            file=audio_file
        )
        return transcription.text

    def speech_to_english_text(self, audio_path: str, model="whisper-1"):
        """
        语音转成英文的文本：语音转文本然后自动翻译成英文
        默认情况下，Whisper API 仅支持小于 25 MB 的文件。
        """
        audio_file = open(audio_path, "rb")
        translation = self.client.audio.translations.create(
            model="whisper-1",
            file=audio_file
        )
        return translation.text

    def run_conversation(self):
        """
        官方例子，将函数调用和调用结果添加到历史对话中，并将其传递给模型，以便模型可以看到函数调用的结果，最后生成响应。
        缺点：自定义程度差，浪费token。感觉只使用确定函数和参数的能力即可，剩下的自己调用函数并将结果封装到新的prompt中更灵活，简单。
        """
        # Step 1: send the conversation and available functions to the model
        messages = [
            {
                "role": "user",
                "content": "What's the weather like in San Francisco, Tokyo, and Paris?"
            }
        ]
        tools = [
            {
                "type": "function",
                "function": {
                    "name": "get_current_weather",
                    "description": "Get the current weather in a given location",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "location": {
                                "type": "string",
                                "description": "The city and state, e.g. San Francisco, CA",
                            },
                            "unit": {
                                "type": "string",
                                "enum": ["celsius", "fahrenheit"]
                            },
                        },
                        "required": ["location"],
                    },
                },
            }
        ]
        response = self.client.chat.completions.create(
            model="gpt-4o",
            messages=messages,
            tools=tools,
            tool_choice="auto",  # auto is default,
            # required: 强制模型始终调用一个或多个函数,
            # {"type": "function", "function": {"name": "my_function"}}: 强制模型仅调用一个特定函数
            # none: 禁用函数调用并强制模型仅生成面向用户的消息
        )
        print(f'--> response: {response}')
        response_message = response.choices[0].message

        tool_calls = response_message.tool_calls

        # Step 2: check if the model wanted to call a function
        if tool_calls:
            # Step 3: call the function
            # Note: the JSON response may not always be valid; be sure to handle errors
            available_functions = {
                "get_current_weather": get_current_weather,
            }  # only one function in this example, but you can have multiple
            messages.append(response_message)  # extend conversation with assistant's reply
            # Step 4: send the info for each function call and function response to the model
            for tool_call in tool_calls:
                function_name = tool_call.function.name
                function_to_call = available_functions[function_name]
                function_args = json.loads(tool_call.function.arguments)
                function_response = function_to_call(
                    location=function_args.get("location"),
                    unit=function_args.get("unit"),
                )
                messages.append(
                    {
                        "tool_call_id": tool_call.id,
                        "role": "tools",
                        "name": function_name,
                        "content": function_response,
                    }
                )  # extend conversation with function response
            second_response = self.client.chat.completions.create(
                model="gpt-4o",
                messages=messages,
            )  # get a new response from the model where it can see the function response
            return second_response

    def func_call(self, user_prompt: str, tools: list, model: str = "gpt-4o", tool_choice="auto") -> list:
        """
        函数调用,
        """
        # Step 1: send the conversation and available functions to the model
        messages = [
            {
                "role": "user",
                "content": user_prompt
            }
        ]
        response = self.client.chat.completions.create(
            model=model,
            messages=messages,
            tools=tools,
            tool_choice=tool_choice,  # auto is default,
            # required: 强制模型始终调用一个或多个函数,
            # {"type": "function", "function": {"name": "my_function"}}: 强制模型仅调用一个特定函数
            # none: 禁用函数调用并强制模型仅生成面向用户的消息
        )
        response_message = response.choices[0].message
        tool_calls = response_message.tool_calls

        function_call_list = []
        # Step 2: check if the model wanted to call a function
        if tool_calls:
            # Note: the JSON response may not always be valid; be sure to handle errors
            for tool_call in tool_calls:
                function_name = tool_call.function.name
                function_args = json.loads(tool_call.function.arguments)
                function_call_list.append([function_name, function_args])
        return function_call_list

    def get_embedding(self, text: str, writer: str, project_id: str, user_id: str, role_id: str,
                      model="text-embedding-3-small"):
        """
        text-embedding-3-large: 最强大的嵌入模型，适用于英语和非英语任务, DIMENSION=3,072
        text-embedding-3-small: 相比第二代 Ada 嵌入模型，性能提升, DIMENSION=1,536
        """
        response = self.client.embeddings.create(
            input=text,
            model=model
        )
        embedding_str = response.data[0].embedding

        return embedding_str

    def ask_instruct_gpt(self, prompt: str, model: str = "gpt-3.5-turbo-instruct", temperature: float = 0,
                         max_tokens: int = 50):
        resp = openai.Completion.create(
            model=model,
            prompt=prompt,
            max_tokens=max_tokens,  # 模型默认为16，感觉太短
            temperature=temperature
        )
        return resp.choices[0].text, resp['usage']

    def upload_finetune_file(self, file_path: str):
        """
        最大文件上传大小为 1 GB
        """
        resp = self.client.files.create(
            file=open(file_path, "rb"),
            purpose="fine-tune"
        )
        return dict(resp)

    def fine_tune_model(self, model: str, file_name: str):
        """
        Fine-tune a model on a dataset
        """
        resp = self.client.fine_tuning.jobs.create(
            training_file=file_name,
            model=model
        )
        return dict(resp)

    def get_finetune_status(self, job_id: str):
        """
        Get the status of a fine-tuning job
        """
        resp = self.client.fine_tuning.jobs.retrieve(job_id)
        return dict(resp)

    def list_finetune_models(self, limit: int = 10) -> list:
        """
        List all fine-tuned models
        """
        resp = self.client.fine_tuning.jobs.list(limit=limit)
        return [dict(i) for i in resp.data]

    def get_image(self, prompt: str):

        ret = self.client.images.generate(
            model="dall-e-3",  # 'gpt-image-1', 'gpt-image-0721-mini-alpha', 'dall-e-2', and 'dall-e-3'."
            # dall-e-2 很差， dall-e-3 可以用
            # 不可以用：'gpt-image-1', 'gpt-image-0721-mini-alpha'
            prompt=prompt
        )
        return ret


class AsyncChatGPT():
    def __init__(self, project_id: str = PROJECT_ID,  api_key: str = OPENAI_API_KEY):
        self.client = AsyncOpenAI(project=project_id, api_key=api_key)

    async def compute_cost(self, model: str, prompt_tokens: int, completion_tokens: int = 0):
        """
        计算使用模型的成本
        """
        if model in ("gpt-4o-2024-05-13",):
            cost = (prompt_tokens * 5 + completion_tokens * 15) / 1000000
        elif model in ("gpt-4o", "gpt-4o-2024-08-06", "gpt-4o-2024-11-20"):
            cost = (prompt_tokens * 2.5 + completion_tokens * 10) / 1000000
        elif model in ("gpt-4o-mini", "gpt-4o-mini-2024-07-18"):
            cost = (prompt_tokens * 0.15 + completion_tokens * 0.6) / 1000000
        elif model in ("text-embedding-3-small",):
            cost = (prompt_tokens * 0.02) / 1000000
        elif model in ("text-embedding-3-large",):
            cost = (prompt_tokens * 0.13) / 1000000
        elif model in ("ada v2",):
            cost = (prompt_tokens * 0.1) / 1000000
        else:
            raise ValueError(f"model: {model} not in the cost list")
        return cost

    async def get_completion(self, message_list: list, model="gpt-4o", temperature=0.7) -> tuple:
        result = ""
        token_use = None
        try:
            response = await self.client.chat.completions.create(
                model=model,
                messages=message_list,
                temperature=temperature
            )
            result = response.choices[0].message.content
            token_use = response.usage
        except Exception as e:
            traceback.print_exc()
        return result, token_use

    async def get_vision_completion(self, system_prompt: str, prompt: str, image_url: str, model: str = "gpt-4o",
                                    temperature=0.7):
        """
        对于长时间运行的对话，我们建议通过 URL 而不是 base64 传递图像。
        还可以通过提前将图像尺寸缩小到小于预期的最大尺寸来改善模型的延迟。
        对于低分辨率模式，我们预计图像尺寸为 512 像素 x 512 像素。对于高分辨率模式，图像的短边应小于 768 像素，长边应小于 2,000 像素。
        """

        response = await self.client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": system_prompt},
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": prompt
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": image_url,
                                "detail": "high"
                            },
                        },  # 可以传多组图片
                    ],
                }
            ],
            temperature=temperature
            # max_tokens=300,
        )

        # print(response)
        # print(response.choices[0].message.content)
        # print(response.choices[0].message.attachments)
        # print(response.choices[0].message.attachments[0].type)

        return response.choices[0].message.content

    async def ask_gpt_by_stream(self, message_list: list, model: str = 'gpt-3.5-turbo', temperature: float = 0.7):
        """
        使用流式调用
        经过简单测试，流式调用第一字的速度快很多，在1-2s左右，整体完成速度，甚至比非流式调用还要快1s-3s左右；
        """
        start_time = time.time()
        try:
            resp = await self.client.chat.completions.create(
                model=model,
                messages=message_list,
                stream=True,
            )

            async for chunk in resp:
                content = chunk.choices[0].delta.content
                if content:
                    # yield f"data:{content}\n\n"
                    yield content
        except Exception as e:
            print(f"Error during GPT streaming: {e}")
            raise
        finally:
            end_time = time.time()
            print(f"Streaming completed in {end_time - start_time:.2f}s")

    async def get_image(self, prompt: str):
        ret = await self.client.images.generate(
            model="gpt-image-1",
            prompt=prompt
        )
        return ret

    async def get_embedding(self, text: str, model="text-embedding-3-small"):
        """
        text-embedding-3-large: 最强大的嵌入模型，适用于英语和非英语任务, DIMENSION=3,072
        text-embedding-3-small: 相比第二代 Ada 嵌入模型，性能提升, DIMENSION=1,536
        """
        response = await self.client.embeddings.create(
            input=text,
            model=model
        )
        embedding_str = response.data[0].embedding

        return embedding_str


CHAT_USE_LOG_SQS = "https://sqs.us-west-2.amazonaws.com/667106354717/ai-agents-prod-ChatModelUseLogSQS-2X2fZnHkcdZQ"
CHAT_LOG_DICT = {}


async def main():
    chat_obj = AsyncChatGPT()

    message_list = [
        {"role": "user", "content": "帮我详细的介绍一下苹果的ASA广告情况，以及如何投放"}
    ]
    async for i in chat_obj.ask_gpt_by_stream(message_list, "gpt-5.2"):
        print(i, end="")


if __name__ == '__main__':
    # chat_obj = ChatGPT()
    #
    # message_list = [
    #     {"role": "user", "content": "你好"}
    # ]
    # ret, token_use = chat_obj.get_completions(message_list, model="gpt-5.2", temperature=1)
    # print(f'--> ret: {ret}')

    # print(f'--> token_use: {token_use}')
    # cost = chat_obj.compute_cost("gpt-4o", token_use.prompt_tokens, token_use.completion_tokens)
    # print(f'--> cost: {cost}')

    # # 生成图片
    # prompt = f"""
    # 生成一个背景透明，游戏中犀牛怪物的角色
    # """
    # image_url = chat_obj.get_image(prompt)
    # print(image_url)

    # # # 文字转语音
    # # text = "Prompt工程是针于Prompt进行结构、内容等维度上优化的AI技术，进而更好地引导与控制模型输出生成更高相关性、准确度和质量的响应内容。"
    # # # chat_obj.text_to_speech(text)
    # # speech_file_path = Path(__file__).parent / "speech_alloy.mp3"
    # # print(f'--> speech_file_path: {speech_file_path}')

    # # speech_file_path = "/Users/cdp/Downloads/朝阳北路101朝阳大悦城8F-08(青年路地铁站B东北口旁) 49.m4a"
    # # text = chat_obj.speech_to_text(speech_file_path)
    # # # text = chat_obj.speech_to_english_text(speech_file_path)
    # # print(f'--> text: {text}')

    # # tools = [
    # #     {
    # #         "type": "function",
    # #         "function": {
    # #             "name": "get_current_weather",
    # #             "description": "Get the current weather in a given location",
    # #             "parameters": {
    # #                 "type": "object",
    # #                 "properties": {
    # #                     "location": {
    # #                         "type": "string",
    # #                         "description": "The city and state, e.g. San Francisco, CA",
    # #                     },
    # #                     "unit": {
    # #                         "type": "string",
    # #                         "enum": ["celsius", "fahrenheit"]
    # #                     },
    # #                 },
    # #                 "required": ["location"],
    # #             },
    # #         },
    # #     }
    # # ]
    # #
    # # ret = chat_obj.func_call("What's the weather like in San Francisco, Tokyo, and Paris?", tools)
    # # print(f"--> ret: {ret}")
    #
    # 异步调用
    asyncio.run(main())
