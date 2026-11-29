"""Unit tests for the chat agent's request parameter handling."""

from weather.chat import agent


def test_temperature_setting_used_for_regular_models(settings):
    settings.LLM_MODEL = "gpt-4o-mini"
    settings.LLM_TEMPERATURE = 0.0
    assert agent._request_temperature() == 0.0


def test_temperature_omitted_for_gemini_3_models(settings):
    # Gemini 3 must run at the provider default (1.0); sending a lower
    # value causes infinite loops and degraded reasoning.
    settings.LLM_MODEL = "gemini/gemini-3.5-flash"
    settings.LLM_TEMPERATURE = 0.0
    assert agent._request_temperature() is None


def test_gemini_3_match_is_case_insensitive(settings):
    settings.LLM_MODEL = "Gemini-3.5-Flash"
    assert agent._request_temperature() is None


def test_invalid_temperature_falls_back_to_zero(settings):
    settings.LLM_MODEL = "gpt-4o-mini"
    settings.LLM_TEMPERATURE = "not-a-number"
    assert agent._request_temperature() == 0.0
