from openai import OpenAI

# 初始化客户端
# 注意：CPA 的 OpenAI 兼容接口通常挂在 /v1 下
client = OpenAI(
    base_url="http://localhost:8317/v1", 
    api_key="ABC-123"  # 随便填，CPA 内部会自动映射你本地的授权
)

def ask_gemini():
    try:
        print("🚀 正在向 Gemini-3 发起远程心理咨询...")
        response = client.chat.completions.create(
            model="gemini-3-pro-preview", # 确保你在 CPA 的模型列表里见过这个 ID
            messages=[
                {"role": "system", "content": "你是一个说话刻薄但技术顶尖的专家。"},
                {"role": "user", "content": "你好，请确认你的模型版本，并告诉我现在的确切时间。"}
            ],
            stream=False # 先用非流式，方便调试
        )
        
        print("\n--- [Gemini-3 的锐评] ---")
        print(response.choices[0].message.content)
        print("--------------------------")
        
    except Exception as e:
        print(f"❌ 翻车了，错误原因: {e}")

if __name__ == "__main__":
    ask_gemini()