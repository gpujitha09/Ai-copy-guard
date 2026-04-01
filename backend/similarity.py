import re
import math
from collections import Counter

AI_MARKERS = {
    "furthermore", "moreover", "in conclusion", "it is important fact",
    "delve", "testament", "tapestry", "crucial", "essential", "vital",
    "in summary", "to summarize", "importantly", "notably", "intricate",
    "multifaceted", "underscores", "ultimately", "fosters", "dynamic"
}

def clean_text(text: str) -> str:
    text = text.lower().strip()
    return re.sub(r'\s+', ' ', text)

def calculate_sentence_score(sentence: str) -> float:
    """Calculates a localized robotic score for a single sentence to power the heatmap."""
    words = clean_text(sentence).split()
    if not words: return 0.0
    
    score = 40.0 # Base uniform score

    # Sentence Length
    if len(words) < 5:
        score -= 20 # Humans write very short fragments often
    elif 12 <= len(words) <= 22:
        score += 15 # AI's optimal comfortable generation length
    elif len(words) > 35:
        score -= 10 # Extremely long run-on sentences are very human

    # Chaotic vs Rigid Punctuation
    chaotic_punct = sentence.count('!') + sentence.count('?') + sentence.count('...')
    if chaotic_punct > 0:
        score -= 30 # AI hates using exclamation marks and question marks
    
    # Vocabulary Check
    for word in words:
        if word in AI_MARKERS:
            score += 40 # Instant jump to high-risk Red Zone
            
    return max(0.0, min(100.0, score))

def calculate_lexical_diversity(words: list) -> float:
    if not words: return 0.0
    unique_words = set(words)
    ttr = len(unique_words) / len(words)
    return min(100.0, max(0.0, ttr * 150))

def calculate_burstiness(sentences: list) -> float:
    lengths = [len(s.split()) for s in sentences if len(s.split()) > 0]
    if not lengths or len(lengths) == 1:
        return 0.0
    
    mean_len = sum(lengths) / len(lengths)
    variance = sum((l - mean_len) ** 2 for l in lengths) / len(lengths)
    std_dev = math.sqrt(variance)
    return min(100.0, (std_dev / 10.0) * 100) if mean_len > 0 else 0

def calculate_readability_and_ai_markers(text: str, words: list, sentences: list) -> float:
    if not words or not sentences: return 0.0
    num_words = len(words)
    num_sentences = len(sentences)
    num_characters = sum(len(w) for w in words)
    
    ari = 4.71 * (num_characters / num_words) + 0.5 * (num_words / num_sentences) - 21.43
    readability = max(0, min(100.0, (ari / 20) * 100))
    
    marker_count = sum(1 for w in words if w in AI_MARKERS)
    marker_density = (marker_count / num_words) * 100 if num_words > 0 else 0
    robotic_score = (readability * 0.4) + (marker_density * 60)
    return min(100.0, robotic_score)

def calculate_rigidness(text: str) -> float:
    commas = text.count(',')
    periods = text.count('.')
    chaotic = text.count('!') + text.count('?') + text.count('...') + text.count('-')
    
    total_punct = commas + periods + chaotic
    if total_punct == 0: return 50.0
    rigidness_ratio = (commas + periods) / total_punct
    return min(100.0, rigidness_ratio * 100)

def extract_sentences(text: str) -> list:
    """Extract raw sentences while preserving punctuation and spacing for heatmap."""
    # Split by standard end-of-sentence punctuation, keeping the delimiter attached
    raw_sentences = re.split(r'(?<=[.!?])\s+', text)
    return [s for s in raw_sentences if s.strip()]

def analyze_single_document(text: str) -> dict:
    words = clean_text(text).split()
    # For metric calculations
    calc_sentences = [s.strip() for s in re.split(r'[.!?]+', text) if s.strip()]
    
    if len(words) < 5:
        return {
            "score": 0, "verdict": "Too Short", "level": "safe",
            "ai_prob": 0, "burstiness": 0, "readability": 0, "matched_phrases": [],
            "heatmap": []
        }
    
    lexical_diversity = calculate_lexical_diversity(words)
    burstiness = calculate_burstiness(calc_sentences)
    robotic_scoring = calculate_readability_and_ai_markers(text, words, calc_sentences)
    rigidness = calculate_rigidness(text)
    
    ai_prob_sim = (
        ((100 - lexical_diversity) * 0.25) +
        ((100 - burstiness) * 0.35) +
        (robotic_scoring * 0.20) +
        (rigidness * 0.20)
    )
    ai_prob_sim = max(0.0, min(100.0, ai_prob_sim))
    
    # Process Heatmap
    raw_sentences = extract_sentences(text)
    heatmap_data = []
    
    # Adjust sentence local scores to pull towards the global document score smoothly
    # to avoid a 99% AI document having entirely green sentences.
    for raw_s in raw_sentences:
        local_score = calculate_sentence_score(raw_s)
        # Blend local score (40%) with global document score (60%)
        blended_score = (local_score * 0.4) + (ai_prob_sim * 0.6)
        
        heatmap_data.append({
            "text": raw_s + " ", # Add a space for visual re-rendering
            "score": round(blended_score, 1)
        })
    
    highlights = []
    if calc_sentences:
        mean_len = sum(len(s.split()) for s in calc_sentences) / len(calc_sentences)
        for s in calc_sentences:
            if abs(len(s.split()) - mean_len) < 2 and len(s.split()) > 5:
                highlights.append(s)
    
    if ai_prob_sim <= 35:
        verdict = "Human Written"
        level = "safe"
    elif ai_prob_sim <= 60:
        verdict = "Likely Human"
        level = "warning"
    elif ai_prob_sim <= 85:
        verdict = "Suspicious (Mix)"
        level = "danger"
    else:
        verdict = "AI Generated"
        level = "critical"
        
    return {
        "score": round(ai_prob_sim, 2),
        "verdict": verdict,
        "level": level,
        "ai_prob": round(ai_prob_sim, 2),
        "burstiness": round(burstiness, 2),
        "readability": round(robotic_scoring, 2),
        "matched_phrases": list(set(highlights[:5])),
        "heatmap": heatmap_data
    }
