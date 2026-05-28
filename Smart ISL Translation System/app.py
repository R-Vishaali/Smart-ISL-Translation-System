import os
import logging
import json
from flask import Flask, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename
from werkzeug.exceptions import RequestEntityTooLarge
import tempfile
import base64
import re

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)

# Configuration
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size
UPLOAD_FOLDER = 'uploads'

# Ensure upload directory exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ISL Video Dictionary with proper video embedding
ISL_VIDEO_DICTIONARY = {
    'hello': {
        'id': 'hello',
        'word': 'hello',
        'videoUrl': '/static/videos/hello.mp4',
        'type': 'local',
        'duration': 2500,
        'description': 'Greeting gesture with raised hand'
    },
    'how': {
        'id': 'how',
        'word': 'how',
        'videoUrl': '/static/videos/how.mp4',
        'type': 'local',
        'duration': 2000,
        'description': 'How sign'
    },
    'happy': {
        'id': 'happy',
        'word': 'happy',
        'videoUrl': '/static/videos/happy.mp4',
        'type': 'local',
        'duration': 1800,
        'description': 'Happy sign'
    },
    'are': {
        'id': 'are',
        'word': 'are',
        'videoUrl': '/static/videos/are.mp4',
        'type': 'local',
        'duration': 1500,
        'description': 'Are sign'
    },
    'your': {
        'id': 'your',
        'word': 'your',
        'videoUrl': '/static/videos/your.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'Your sign'
    },
    'you': {
        'id': 'you',
        'word': 'you',
        'videoUrl': '/static/videos/you.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'You sign'
    },
    'want': {
        'id': 'want',
        'word': 'want',
        'videoUrl': '/static/videos/want.mp4',
        'type': 'local',
        'duration': 1800,
        'description': 'Want sign'
    },
    'doctor': {
        'id': 'doctor',
        'word': 'doctor',
        'videoUrl': '/static/videos/doctor.mp4',
        'type': 'local',
        'duration': 2000,
        'description': 'Doctor sign'
    },  
    'what': {
        'id': 'what',
        'word': 'what',
        'videoUrl': '/static/videos/what.mp4',
        'type': 'local',
        'duration': 2200,
        'description': 'What sign'
    },
    'name': {
        'id': 'name',
        'word': 'name',
        'videoUrl': '/static/videos/name.mp4',
        'type': 'local',
        'duration': 1900,
        'description': 'Name sign'
    },
    'good': {
        'id': 'good',
        'word': 'good',
        'videoUrl': '/static/videos/good.mp4',
        'type': 'local',
        'duration': 1600,
        'description': 'Good sign'
    },
    'morning': {
        'id': 'morning',
        'word': 'morning',
        'videoUrl': '/static/videos/morning.mp4',
        'type': 'local',
        'duration': 2100,
        'description': 'Morning sign'
    },
    'thank': {
        'id': 'thank',
        'word': 'thank',
        'videoUrl': '/static/videos/thank.mp4',
        'type': 'local',
        'duration': 1800,
        'description': 'Thank you sign'
    },
    'please': {
        'id': 'please',
        'word': 'please',
        'videoUrl': '/static/videos/please.mp4',
        'type': 'local',
        'duration': 1600,
        'description': 'Please sign'
    },
    'yes': {
        'id': 'yes',
        'word': 'yes',
        'videoUrl': '/static/videos/yes.mp4',
        'type': 'local',
        'duration': 1200,
        'description': 'Yes sign'
    },
    'i': {
        'id': 'i',
        'word': 'i',
        'videoUrl': '/static/videos/i.mp4',
        'type': 'local',
        'duration': 1000,
        'description': 'I / Me sign'
    },
    'dont': {
        'id': 'dont',
        'word': 'dont',
        'videoUrl': '/static/videos/dont.mp4',
        'type': 'local',
        'duration': 1200,
        'description': 'Dont sign'
    },
    'answer': {
        'id': 'answer',
        'word': 'answer',
        'videoUrl': '/static/videos/answer.mp4',
        'type': 'local',
        'duration': 1500,
        'description': 'Answer sign'
    },
    'question': {
        'id': 'question',
        'word': 'question',
        'videoUrl': '/static/videos/question.mp4',
        'type': 'local',
        'duration': 1600,
        'description': 'Question sign'
    },
    'feel': {
        'id': 'feel',
        'word': 'feel',
        'videoUrl': '/static/videos/feel.mp4',
        'type': 'local',
        'duration': 1500,
        'description': 'Feel sign'
    },
    'fever': {
        'id': 'fever',
        'word': 'fever',
        'videoUrl': '/static/videos/fever.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'Fever sign'
    },
    'few': {
        'id': 'few',
        'word': 'few',
        'videoUrl': '/static/videos/few.mp4',
        'type': 'local',
        'duration': 1300,
        'description': 'Few sign'
    },
    'find': {
        'id': 'find',
        'word': 'find',
        'videoUrl': '/static/videos/find.mp4',
        'type': 'local',
        'duration': 1500,
        'description': 'Find sign'
    },
    'goodmorning': {
        'id': 'goodmorning',
        'word': 'good morning',
        'videoUrl': '/static/videos/goodmorning.mp4',
        'type': 'local',
        'duration': 2500,
        'description': 'Good Morning greeting sign'
    },
    'goodafternoon': {
        'id': 'goodafternoon',
        'word': 'good afternoon',
        'videoUrl': '/static/videos/goodafternoon.mp4',
        'type': 'local',
        'duration': 2500,
        'description': 'Good Afternoon greeting sign'
    },
    'goodevening': {
        'id': 'goodevening',
        'word': 'good evening',
        'videoUrl': '/static/videos/goodevening.mp4',
        'type': 'local',
        'duration': 2500,
        'description': 'Good Evening greeting sign'
    },
    'goodnight': {
        'id': 'goodnight',
        'word': 'good night',
        'videoUrl': '/static/videos/goodnight.mp4',
        'type': 'local',
        'duration': 2500,
        'description': 'Good Night greeting sign'
    },
    'sad': {
        'id': 'sad',
        'word': 'sad',
        'videoUrl': '/static/videos/sad.mp4',
        'type': 'local',
        'duration': 1500,
        'description': 'Sad sign'
    },
    'see': {
        'id': 'see',
        'word': 'see',
        'videoUrl': '/static/videos/see.mp4',
        'type': 'local',
        'duration': 1500,
        'description': 'See sign'
    },
    'it': {
        'id': 'it',
        'word': 'it',
        'videoUrl': '/static/videos/it.mp4',
        'type': 'local',
        'duration': 1200,
        'description': 'It sign'
    },
    'live': {
        'id': 'live',
        'word': 'live',
        'videoUrl': '/static/videos/live.mp4',
        'type': 'local',
        'duration': 1200,
        'description': 'live sign'
    },
    'why': {
        'id': 'why',
        'word': 'why',
        'videoUrl': '/static/videos/why.mp4',
        'type': 'local',
        'duration': 1200,
        'description': 'why sign'
    },
    'where': {
        'id': 'where',
        'word': 'where',
        'videoUrl': '/static/videos/where.mp4',
        'type': 'local',
        'duration': 1200,
        'description': 'where sign'
    },
    'show': {
        'id': 'show',
        'word': 'show',
        'videoUrl': '/static/videos/show.mp4',
        'type': 'local',
        'duration': 1200,
        'description': 'show sign'
    },  
    'who': {
        'id': 'who',
        'word': 'who',
        'videoUrl': '/static/videos/who.mp4',
        'type': 'local',
        'duration': 1200,
        'description': 'who sign'
    },              
    'on': {
        'id': 'on',
        'word': 'on',
        'videoUrl': '/static/videos/on.mp4',
        'type': 'local',
        'duration': 1200,
        'description': 'on sign'
    }, 
    'from': {
        'id': 'from',
        'word': 'from',
        'videoUrl': '/static/videos/from.mp4',
        'type': 'local',
        'duration': 1200,
        'description': 'from sign'
    }, 
    'like': {
        'id': 'like',
        'word': 'like',
        'videoUrl': '/static/videos/like.mp4',
        'type': 'local',
        'duration': 1200,
        'description': 'like sign'
    }, 
    'education': {
        'id': 'education',
        'word': 'education',
        'videoUrl': '/static/videos/education.mp4',
        'type': 'local',
        'duration': 1200,
        'description': 'education sign'
    },
    'yesterday': {
        'id': 'yesterday',
        'word': 'yesterday',
        'videoUrl': '/static/videos/yesterday.mp4',
        'type': 'local',
        'duration': 1200,
        'description': 'yesterday sign'
    },        
    'sorry': {
        'id': 'sorry',
        'word': 'sorry',
        'videoUrl': '/static/videos/sorry.mp4',
        'type': 'local',
        'duration': 1800,
        'description': 'Sorry sign'
    },
    'come': {
        'id': 'come',
        'word': 'come',
        'videoUrl': '/static/videos/come.mp4',
        'type': 'local',
        'duration': 1800,
        'description': 'come sign'
    },
    'again': {
        'id': 'again',
        'word': 'again',
        'videoUrl': '/static/videos/again.mp4',
        'type': 'local',
        'duration': 1900,
        'description': 'again sign'
    },    
    'rest': {
        'id': 'rest',
        'word': 'rest',
        'videoUrl': '/static/videos/rest.mp4',
        'type': 'local',
        'duration': 1900,
        'description': 'Rest sign'
    },
    'water': {
        'id': 'water',
        'word': 'water',
        'videoUrl': '/static/videos/water.mp4',
        'type': 'local',
        'duration': 1500,
        'description': 'Water sign'
    },
    'problem': {
        'id': 'problem',
        'word': 'problem',
        'videoUrl': '/static/videos/problem.mp4',
        'type': 'local',
        'duration': 2000,
        'description': 'Problem sign'
    },
    'take': {
        'id': 'take',
        'word': 'take',
        'videoUrl': '/static/videos/take.mp4',
        'type': 'local',
        'duration': 1600,
        'description': 'Take sign'
    },
    'home': {
        'id': 'home',
        'word': 'home',
        'videoUrl': '/static/videos/home.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'Home sign'
    },
    'after': {
        'id': 'after',
        'word': 'after',
        'videoUrl': '/static/videos/after.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'after sign'
    },
    'thank you': {
        'id': 'thank you',
        'word': 'thank you',
        'videoUrl': '/static/videos/thank.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'thank you sign'
    },
    'today': {
        'id': 'today',
        'word': 'today',
        'videoUrl': '/static/videos/today.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'today sign'
    },
    'doing': {
        'id': 'doing',
        'word': 'doing',
        'videoUrl': '/static/videos/Do.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'doing sign'
    },
    'hi': {
        'id': 'hi',
        'word': 'hi',
        'videoUrl': '/static/videos/hello.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'hi sign'
    },
    'tired': {
        'id': 'tired',
        'word': 'tired',
        'videoUrl': '/static/videos/tired.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'tired sign'
    },
    'food': {
        'id': 'food',
        'word': 'food',
        'videoUrl': '/static/videos/food.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'food sign'
    },
    'eat': {
        'id': 'eat',
        'word': 'eat',
        'videoUrl': '/static/videos/eat.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'eat sign'
    },
      'love': {
        'id': 'love',
        'word': 'love',
        'videoUrl': '/static/videos/love.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'love sign'
    },    
      'me': {
        'id': 'me',
        'word': 'me',
        'videoUrl': '/static/videos/i.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'me sign'
    },
      'give': {
        'id': 'give',
        'word': 'give',
        'videoUrl': '/static/videos/give.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'give sign'
    },
      'lunch': {
        'id': 'lunch',
        'word': 'lunch',
        'videoUrl': '/static/videos/lunch.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'lunch sign'
    },        
      'friend': {
        'id': 'friend',
        'word': 'friend',
        'videoUrl': '/static/videos/friend.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'friend sign'
    }, 
      'feeling': {
        'id': 'feeling',
        'word': 'feeling',
        'videoUrl': '/static/videos/feel.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'feeling sign'
    },
      'ok': {
        'id': 'ok',
        'word': 'ok',
        'videoUrl': '/static/videos/okay.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'ok sign'
    },
      'on': {
        'id': 'on',
        'word': 'on',
        'videoUrl': '/static/videos/on.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'on sign'
    },
      'not': {
        'id': 'not',
        'word': 'not',
        'videoUrl': '/static/videos/no.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'not sign'
    },
      'no': {
        'id': 'no',
        'word': 'no',
        'videoUrl': '/static/videos/no.mp4',
        'type': 'local',
        'duration': 1700,
        'description': 'no sign'
    }, 
                     
}



def get_isl_video(token):
    """Get ISL video metadata for a token"""
    return ISL_VIDEO_DICTIONARY.get(token.lower())

def isl_grammar_convert(english_text):
    """Convert English text to ISL grammar"""
    # Normalize text
    text = english_text.lower().strip()
    
    # Handle multi-word phrases first
    if "what is your name" in text:
        return "your name what", ["your", "name", "what"]
    if "how are you" in text:
        return "you how", ["you", "how"]
    if "good morning" in text:
        return " good morning", ["goodmorning"]
    if "thank you" in text:
        return "thank", ["thank"]
    if "please" in text:
        return "please", ["please"]
    if "take rest at home" in text:
        return "home rest take", ["home", "rest", "take"]
    if "hello how are you and what is your name" in text:
        return "hello you how your name what",["hello","you","how","your","name","what"]
    if "i dont't understand" in text or "i don't know" in text:
        return "i understand not", ["i", "understand", "not"]
    if "i feel happy" in text:
        return "i happy feel", ["i", "happy", "feel"]
    if "i feel sad" in text:
        return "i sad feel", ["i", "sad", "feel"]
    if "i feel fever" in text:
        return "i fever feel", ["i", "fever", "feel"]
    
    if "do you want water" in text:
        return "you water want", ["you", "water", "want"]
    if "i want to see the doctor" in text:
        return "i want see doctor", ["i", "want", "see", "doctor"]
    if "what problem do you have" in text:
        return "problem you what", ["problem", "you", "what"]
    
    # Remove filler words
    filler_words = {'is', 'am', 'are', 'the', 'a', 'an', 'to', 'of', 'do', 'does', 'did', 'will', 'shall'}
    words = [word for word in re.findall(r'\b\w+\b', text) if word not in filler_words]
    
    if not words:
        return "", []
    
    # Basic ISL grammar rules
    tokens = []
    sentence_parts = {'subject': [], 'time': [], 'place': [], 'object': [], 'verb': [], 'question': [], 'negation': []}
    
    # Identify pronouns and place them first
    pronouns = {'i', 'you', 'he', 'she', 'we', 'they', 'me', 'him', 'her', 'us', 'them', 'my', 'your', 'his', 'our', 'their'}
    question_words = {'what', 'when', 'where', 'why', 'how', 'who', 'which'}
    time_words = {'morning', 'night', 'today', 'tomorrow', 'yesterday'}
    negations = {'not', 'no', 'never'}
    
    for word in words:
        if word in pronouns:
            sentence_parts['subject'].append(word)
        elif word in question_words:
            sentence_parts['question'].append(word)
        elif word in time_words:
            sentence_parts['time'].append(word)
        elif word in negations:
            sentence_parts['negation'].append(word)
        else:
            # Simple heuristic: if it's a common verb, treat as verb
            common_verbs = {'go', 'come', 'help', 'want', 'need', 'like', 'have', 'eat', 'drink', 'sleep'}
            if word in common_verbs:
                sentence_parts['verb'].append(word)
            else:
                sentence_parts['object'].append(word)
    
    # Construct ISL sentence order: subject + time + place + object + verb + negation + question
    isl_parts = []
    for part_type in ['subject', 'time', 'place', 'object', 'verb', 'negation', 'question']:
        isl_parts.extend(sentence_parts[part_type])
    
    # If no clear structure found, keep original order but remove filler words
    if not isl_parts:
        isl_parts = words
    
    tokens = isl_parts
    isl_sentence = ' '.join(tokens)
    
    return isl_sentence, tokens

def get_isl_sequence_from_tokens(tokens):
    """Map ISL tokens to video sequence"""
    sequence = []
    missing_tokens = []
    
    for token in tokens:
        video_data = get_isl_video(token)
        if video_data:
            sequence.append(video_data)
        else:
            missing_tokens.append(token)
    
    return sequence, missing_tokens

@app.route('/')
def index():
    """Serve the main application"""
    return send_from_directory('static', 'index.html')



@app.route('/api/health')
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'ISL Converter API',
        'version': '1.0.0'
    })

@app.route('/api/isl-database')
def get_isl_database():
    """Return the ISL video lexicon"""
    return jsonify({
        'success': True,
        'database': ISL_VIDEO_DICTIONARY,
        'total_entries': len(ISL_VIDEO_DICTIONARY)
    })

@app.route('/api/text-to-isl', methods=['POST'])
def convert_text_to_isl():
    """Convert English text to ISL"""
    try:
        data = request.get_json()
        if not data or 'text' not in data:
            return jsonify({'success': False, 'error': 'Text field is required'}), 400
        
        english_text = data['text'].strip()
        if not english_text:
            return jsonify({'success': False, 'error': 'Text cannot be empty'}), 400
        
        # Convert to ISL grammar
        isl_sentence, tokens = isl_grammar_convert(english_text)
        
        # Get video sequence
        isl_sequence, missing_tokens = get_isl_sequence_from_tokens(tokens)
        
        logger.info(f"Converted text: '{english_text}' -> ISL: '{isl_sentence}' (tokens: {tokens})")
        
        return jsonify({
            'success': True,
            'text': english_text,
            'isl_sentence': isl_sentence,
            'isl_tokens': tokens,
            'isl_sequence': isl_sequence,
            'missing_tokens': missing_tokens,
            'word_count': len(tokens),
            'video_count': len(isl_sequence)
        })
        
    except Exception as e:
        logger.error(f"Error in text-to-isl conversion: {str(e)}")
        return jsonify({'success': False, 'error': 'Internal server error'}), 500

@app.route('/api/speech-to-isl', methods=['POST'])
def speech_to_isl():
    """Convert speech to ISL through browser's speech recognition"""
    try:
        data = request.get_json()
        if not data or 'transcript' not in data:
            return jsonify({'success': False, 'error': 'Transcript is required'}), 400
        
        transcript = data['transcript'].strip()
        if not transcript:
            return jsonify({'success': False, 'error': 'Transcript cannot be empty'}), 400
        
        # Convert to ISL grammar
        isl_sentence, tokens = isl_grammar_convert(transcript)
        
        # Get video sequence
        isl_sequence, missing_tokens = get_isl_sequence_from_tokens(tokens)
        
        logger.info(f"Speech converted: '{transcript}' -> ISL: '{isl_sentence}'")
        
        return jsonify({
            'success': True,
            'transcript': transcript,
            'isl_sentence': isl_sentence,
            'isl_tokens': tokens,
            'isl_sequence': isl_sequence,
            'missing_tokens': missing_tokens,
            'word_count': len(tokens),
            'video_count': len(isl_sequence)
        })
        
    except Exception as e:
        logger.error(f"Error in speech-to-isl conversion: {str(e)}")
        return jsonify({'success': False, 'error': 'Internal server error'}), 500


# Create a directory for sample videos
os.makedirs('static/videos', exist_ok=True)

# Error handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({'success': False, 'error': 'Endpoint not found'}), 404

@app.errorhandler(413)
@app.errorhandler(RequestEntityTooLarge)
def file_too_large(error):
    return jsonify({'success': False, 'error': 'File too large. Maximum size is 16MB'}), 413

@app.errorhandler(400)
def bad_request(error):
    return jsonify({'success': False, 'error': 'Bad request'}), 400

@app.errorhandler(500)
def internal_error(error):
    logger.error(f"Internal server error: {str(error)}")
    return jsonify({'success': False, 'error': 'Internal server error'}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
