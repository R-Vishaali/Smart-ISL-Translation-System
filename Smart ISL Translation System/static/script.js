class ISLConverter {
  constructor() {
    this.isRecording = false;
    this.recognition = null;
    this.currentResult = null;
    this.isPlaying = false;
    this.currentVideoIndex = 0;

    this.initializeElements();
    this.initializeSpeechRecognition();
    this.bindEvents();
  }

  initializeElements() {
    // Speech elements
    this.recordBtn = document.getElementById("recordBtn");
    this.recordIcon = document.getElementById("recordIcon");
    this.recordText = document.getElementById("recordText");
    this.transcriptSection = document.getElementById("transcriptSection");
    this.transcript = document.getElementById("transcript");
    this.convertSpeechBtn = document.getElementById("convertSpeechBtn");

    // Text elements
    this.textInput = document.getElementById("textInput");
    this.convertTextBtn = document.getElementById("convertTextBtn");

    // Results elements
    this.resultsSection = document.getElementById("resultsSection");
    this.originalText = document.getElementById("originalText");
    this.islGrammar = document.getElementById("islGrammar");
    this.videoCount = document.getElementById("videoCount");
    this.islTokens = document.getElementById("islTokens");
    this.missingSection = document.getElementById("missingSection");
    this.missingTokens = document.getElementById("missingTokens");

    // Video elements
    this.videoControls = document.getElementById("videoControls");
    this.playBtn = document.getElementById("playBtn");
    this.playIcon = document.getElementById("playIcon");
    this.playText = document.getElementById("playText");
    this.resetBtn = document.getElementById("resetBtn");
    this.videoDisplay = document.getElementById("videoDisplay");
    this.currentVideoText = document.getElementById("currentVideoText");
    this.currentWord = document.getElementById("currentWord");
    this.videoDescription = document.getElementById("videoDescription");
    this.videoProgress = document.getElementById("videoProgress");
    this.islVideo = document.getElementById("islVideo");
    this.videoSource = document.getElementById("videoSource");

    // Status message
    this.statusMessage = document.getElementById("statusMessage");
  }

  initializeSpeechRecognition() {
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      this.recognition = new SpeechRecognition();

      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = "en-US";

      this.recognition.onstart = () => {
        this.isRecording = true;
        this.updateRecordButton();
        this.showStatus("🎤 Recording started. Speak clearly...", "info");
      };

      this.recognition.onresult = (event) => {
        let finalTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        if (finalTranscript) {
          this.transcript.textContent = finalTranscript;
          this.transcriptSection.style.display = "block";
        }
      };

      this.recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);
        this.isRecording = false;
        this.updateRecordButton();
        this.showStatus("⚠️ Microphone error. Please check permissions.", "error");
      };

      this.recognition.onend = () => {
        this.isRecording = false;
        this.updateRecordButton();
        this.showStatus("Recording stopped.", "info");
      };
    } else {
      this.showStatus("❌ Speech recognition not supported in this browser.", "error");
      this.recordBtn.disabled = true;
    }
  }

  bindEvents() {
    this.recordBtn.addEventListener("click", () => this.toggleRecording());
    this.convertSpeechBtn.addEventListener("click", () => this.convertSpeechToISL());
    this.convertTextBtn.addEventListener("click", () => this.convertTextToISL());
    this.playBtn.addEventListener("click", () => this.playISLSequence());
    this.resetBtn.addEventListener("click", () => this.resetAll());

    // Enable/disable text convert button dynamically
    this.textInput.addEventListener("input", () => {
      this.convertTextBtn.disabled = !this.textInput.value.trim();
    });
  }

  toggleRecording() {
    if (!this.recognition) return;

    if (this.isRecording) {
      this.recognition.stop();
    } else {
      this.recognition.start();
    }
  }

  updateRecordButton() {
    if (this.isRecording) {
      this.recordIcon.textContent = "⏹️";
      this.recordText.textContent = "Stop Recording";
      this.recordBtn.classList.add("recording");
    } else {
      this.recordIcon.textContent = "🎤";
      this.recordText.textContent = "Start Recording";
      this.recordBtn.classList.remove("recording");
    }
  }

  async convertSpeechToISL() {
    const transcriptText = this.transcript.textContent.trim();
    if (!transcriptText) return;

    try {
      const response = await fetch("/api/speech-to-isl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: transcriptText }),
      });

      const result = await response.json();
      if (result.success) {
        this.displayResults(result);
        this.showStatus("✅ Speech converted successfully!", "success");
      } else {
        this.showStatus(result.error || "Conversion failed", "error");
      }
    } catch (error) {
      console.error("Error converting speech to ISL:", error);
      this.showStatus("❌ Network error. Try again.", "error");
    }
  }

  async convertTextToISL() {
    const text = this.textInput.value.trim();
    if (!text) return;

    try {
      const response = await fetch("/api/text-to-isl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      const result = await response.json();
      if (result.success) {
        this.displayResults(result);
        this.showStatus("✅ Text converted successfully!", "success");
      } else {
        this.showStatus(result.error || "Conversion failed", "error");
      }
    } catch (error) {
      console.error("Error converting text to ISL:", error);
      this.showStatus("❌ Network error. Try again.", "error");
    }
  }

  displayResults(result) {
    this.currentResult = result;
    this.currentVideoIndex = 0;

    // Show results section
    this.resultsSection.style.display = "block";
 // Show video controls if there are videos to play
    if (result.isl_sequence && result.isl_sequence.length > 0) {
        this.videoControls.style.display = "block";
    } else {
        this.videoControls.style.display = "none";
    }
    // Text results
    this.originalText.textContent = result.text || result.transcript || "";
    this.islGrammar.textContent = result.isl_sentence || "";
    this.videoCount.textContent = result.video_count || 0;

    // ISL tokens
    this.islTokens.innerHTML = "";
    (result.isl_tokens || []).forEach((token) => {
      const tokenElement = document.createElement("span");
      tokenElement.className = "token";
      tokenElement.textContent = token;

      const hasVideo = (result.isl_sequence || []).some((video) => video.word === token);
      tokenElement.classList.add(hasVideo ? "available" : "missing");

      this.islTokens.appendChild(tokenElement);
    });

    // Missing tokens
    if (result.missing_tokens && result.missing_tokens.length > 0) {
      this.missingSection.style.display = "block";
      this.missingTokens.innerHTML = "";
      result.missing_tokens.forEach((token) => {
        const tokenElement = document.createElement("span");
        tokenElement.className = "token missing";
        tokenElement.textContent = token;
        this.missingTokens.appendChild(tokenElement);
      });
      this.showStatus(`${result.missing_tokens.length} words missing in ISL`, "error");
    } else {
      this.missingSection.style.display = "none";
    }

    // Scroll to results
    this.resultsSection.scrollIntoView({ behavior: "smooth" });
  }

  playISLSequence() {
    if (!this.currentResult || !this.currentResult.isl_sequence?.length) return;

    this.isPlaying = true;
    this.currentVideoIndex = 0;
    this.updatePlayButton();
    this.videoDisplay.style.display = "block";

    this.playNextVideo();
  }

  playNextVideo() {
    if (!this.isPlaying || this.currentVideoIndex >= this.currentResult.isl_sequence.length) {
      this.isPlaying = false;
      this.updatePlayButton();
      this.islVideo.pause();
      this.islVideo.currentTime = 0;
      return;
    }

    const currentVideo = this.currentResult.isl_sequence[this.currentVideoIndex];

    // Highlight current token
    const tokens = this.islTokens.querySelectorAll(".token.available");
    tokens.forEach((token) => token.classList.remove("current"));
    if (tokens[this.currentVideoIndex]) {
      tokens[this.currentVideoIndex].classList.add("current");
    }

    // Update video details
    this.currentWord.textContent = currentVideo.word || "";
    this.videoDescription.textContent = currentVideo.description || "";
    this.videoProgress.textContent = `Video ${this.currentVideoIndex + 1} of ${this.currentResult.isl_sequence.length}`;

if (currentVideo.videoUrl) {
  this.videoSource.src = currentVideo.videoUrl;
  this.islVideo.load();
  this.islVideo.play().catch((err) => {
    console.error("Video play error:", err);
    this.showStatus(`⚠️ Cannot play video for "${currentVideo.word}"`, "error");
  });

  this.islVideo.onended = () => {
    this.currentVideoIndex++;
    setTimeout(() => this.playNextVideo(), 400);
  };
} else {
  // Skip missing video
  this.currentVideoIndex++;
  setTimeout(() => this.playNextVideo(), currentVideo.duration || 2000);
}
  }

  updatePlayButton() {
    if (this.isPlaying) {
      this.playIcon.textContent = "⏸️";
      this.playText.textContent = "Playing...";
      this.playBtn.disabled = true;
    } else {
      this.playIcon.textContent = "▶️";
      this.playText.textContent = "Play ISL Sequence";
      this.playBtn.disabled = false;

      // Clear highlights
      const tokens = this.islTokens.querySelectorAll(".token");
      tokens.forEach((token) => token.classList.remove("current"));
    }
  }

  resetAll() {
    // Reset speech
    this.transcript.textContent = "";
    this.transcriptSection.style.display = "none";
    if (this.recognition && this.isRecording) this.recognition.stop();

    // Reset text
    this.textInput.value = "";
    this.convertTextBtn.disabled = true;

    // Reset results
    this.resultsSection.style.display = "none";
    this.videoDisplay.style.display = "none";
    this.currentResult = null;
    this.isPlaying = false;
    this.currentVideoIndex = 0;
    this.updatePlayButton();

    this.showStatus("🔄 Reset complete", "info");
  }

  showStatus(message, type = "info") {
    this.statusMessage.textContent = message;
    this.statusMessage.className = `status-message ${type}`;
    this.statusMessage.style.display = "block";

    clearTimeout(this.hideTimeout);
    this.hideTimeout = setTimeout(() => {
      this.statusMessage.style.display = "none";
    }, 4000);
  }
}

// Initialize app
document.addEventListener("DOMContentLoaded", () => {
  new ISLConverter();
});
