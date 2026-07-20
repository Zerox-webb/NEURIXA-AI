from deep_translator import GoogleTranslator
from schemas.neurixa_schemas import FinalOutput, TranslatedOutput

async def translate_text(text: str, dest: str) -> str:
    """
    Wrapper for deep-translator GoogleTranslator.
    """
    if not text:
        return text
    try:
        result = GoogleTranslator(source='auto', target=dest).translate(text)
        return result
    except Exception as e:
        print(f"Translation error: {e}")
        return text

async def translate_final_output(output: FinalOutput, target_lang: str) -> TranslatedOutput:
    """
    Stage 12: Translate FinalOutput report structure.
    """
    translated = output.model_copy(deep=True)
    translated.llm_recommendations = await translate_text(translated.llm_recommendations, target_lang)
    
    for alert in translated.safety_alerts:
        alert.message = await translate_text(alert.message, target_lang)
        alert.action_required = await translate_text(alert.action_required, target_lang)
        
    return TranslatedOutput(
        original_output=output,
        translated_output=translated,
        language=target_lang
    )
