"use client"

import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Mic, MicOff, Play, Pause, RotateCcw, Type, Volume2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface ISLVideo {
  id: string
  word: string
  videoUrl: string
  type: "youtube" | "local"
  duration: number
  description: string
}

interface ConversionResult {
  success: boolean
  text: string
  isl_sentence: string
  isl_tokens: string[]
  isl_sequence: ISLVideo[]
  missing_tokens: string[]
  word_count: number
  video_count: number
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList
  resultIndex: number
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string
  message: string
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  start(): void
  stop(): void
  onstart: ((this: SpeechRecognition, ev: Event) => any) | null
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any) | null
  onend: ((this: SpeechRecognition, ev: Event) => any) | null
}

declare global {
  interface Window {
    SpeechRecognition: {
      new (): SpeechRecognition
    }
    webkitSpeechRecognition: {
      new (): SpeechRecognition
    }
  }
}

export default function ISLConverter() {
  const [isRecording, setIsRecording] = useState(false)
  const [transcript, setTranscript] = useState("")
  const [textInput, setTextInput] = useState("")
  const [conversionResult, setConversionResult] = useState<ConversionResult | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0)
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null)
  const { toast } = useToast()

  const initializeSpeechRecognition = useCallback(() => {
    if (typeof window !== "undefined") {
      // Check for browser support
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition

      if (!SpeechRecognition) {
        toast({
          title: "Speech recognition not supported",
          description: "Please use a modern browser with speech recognition support",
          variant: "destructive",
        })
        return
      }

      const recognition = new SpeechRecognition()

      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = "en-US"

      recognition.onstart = () => {
        setIsRecording(true)
        toast({
          title: "Recording started",
          description: "Speak clearly into your microphone",
        })
      }

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let finalTranscript = ""
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript
          }
        }
        if (finalTranscript) {
          setTranscript(finalTranscript)
        }
      }

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.error("Speech recognition error:", event.error)
        setIsRecording(false)
        toast({
          title: "Recording error",
          description: "Please check your microphone permissions",
          variant: "destructive",
        })
      }

      recognition.onend = () => {
        setIsRecording(false)
      }

      setRecognition(recognition)
    }
  }, [toast])

  // Start/stop recording
  const toggleRecording = () => {
    if (!recognition) {
      initializeSpeechRecognition()
      return
    }

    if (isRecording) {
      recognition.stop()
    } else {
      recognition.start()
    }
  }

  // Convert text to ISL
  const convertToISL = async (text: string) => {
    try {
      const result = await convertTextToISL(text)
      setConversionResult(result)
      setCurrentVideoIndex(0)

      if (result.missing_tokens.length > 0) {
        toast({
          title: "Some words not found",
          description: `${result.missing_tokens.length} words don't have ISL videos yet`,
          variant: "destructive",
        })
      } else {
        toast({
          title: "Conversion successful",
          description: `Converted to ${result.video_count} ISL signs`,
        })
      }
    } catch (error) {
      toast({
        title: "Conversion failed",
        description: "Please try again",
        variant: "destructive",
      })
    }
  }

  // Handle speech conversion
  const handleSpeechConversion = () => {
    if (transcript.trim()) {
      convertToISL(transcript)
    }
  }

  // Handle text conversion
  const handleTextConversion = () => {
    if (textInput.trim()) {
      convertToISL(textInput)
    }
  }

  // Play ISL sequence
  const playISLSequence = () => {
    if (!conversionResult?.isl_sequence.length) return

    setIsPlaying(true)
    setCurrentVideoIndex(0)

    // Simulate video playback timing
    let index = 0
    const playNext = () => {
      if (index < conversionResult.isl_sequence.length - 1) {
        index++
        setCurrentVideoIndex(index)
        setTimeout(playNext, conversionResult.isl_sequence[index - 1].duration)
      } else {
        setIsPlaying(false)
      }
    }

    if (conversionResult.isl_sequence.length > 0) {
      setTimeout(playNext, conversionResult.isl_sequence[0].duration)
    }
  }

  // Reset everything
  const resetAll = () => {
    setTranscript("")
    setTextInput("")
    setConversionResult(null)
    setIsPlaying(false)
    setCurrentVideoIndex(0)
    if (recognition && isRecording) {
      recognition.stop()
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-gray-900">ISL Converter</h1>
          <p className="text-lg text-gray-600">Convert English speech and text to Indian Sign Language</p>
        </div>

        {/* Input Methods */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Speech Input */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Volume2 className="h-5 w-5" />
                Speech Input
              </CardTitle>
              <CardDescription>Record your voice and convert speech to ISL</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={toggleRecording}
                variant={isRecording ? "destructive" : "default"}
                className="w-full"
                size="lg"
              >
                {isRecording ? (
                  <>
                    <MicOff className="h-4 w-4 mr-2" />
                    Stop Recording
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4 mr-2" />
                    Start Recording
                  </>
                )}
              </Button>

              {transcript && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Transcript:</p>
                  <div className="p-3 bg-gray-50 rounded-lg text-sm">{transcript}</div>
                  <Button onClick={handleSpeechConversion} className="w-full">
                    Convert to ISL
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Text Input */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Type className="h-5 w-5" />
                Text Input
              </CardTitle>
              <CardDescription>Type your message and convert text to ISL</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="Type your message here..."
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                className="min-h-[100px]"
              />
              <Button onClick={handleTextConversion} className="w-full" disabled={!textInput.trim()}>
                Convert to ISL
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Conversion Results */}
        {conversionResult && (
          <Card>
            <CardHeader>
              <CardTitle>ISL Conversion Result</CardTitle>
              <CardDescription>Your message converted to Indian Sign Language grammar</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium mb-2">Original Text:</p>
                  <div className="p-3 bg-gray-50 rounded-lg text-sm">{conversionResult.text}</div>
                </div>
                <div>
                  <p className="text-sm font-medium mb-2">ISL Grammar:</p>
                  <div className="p-3 bg-blue-50 rounded-lg text-sm">{conversionResult.isl_sentence}</div>
                </div>
              </div>

              {/* ISL Tokens */}
              <div>
                <p className="text-sm font-medium mb-2">ISL Signs ({conversionResult.video_count} available):</p>
                <div className="flex flex-wrap gap-2">
                  {conversionResult.isl_tokens.map((token, index) => {
                    const hasVideo = conversionResult.isl_sequence.some((video) => video.word === token)
                    return (
                      <Badge
                        key={index}
                        variant={hasVideo ? "default" : "destructive"}
                        className={currentVideoIndex === index && isPlaying ? "ring-2 ring-blue-500" : ""}
                      >
                        {token}
                      </Badge>
                    )
                  })}
                </div>
              </div>

              {/* Missing Tokens */}
              {conversionResult.missing_tokens.length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2 text-red-600">Missing Signs:</p>
                  <div className="flex flex-wrap gap-2">
                    {conversionResult.missing_tokens.map((token, index) => (
                      <Badge key={index} variant="outline" className="text-red-600 border-red-200">
                        {token}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Video Player Controls */}
              {conversionResult.isl_sequence.length > 0 && (
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Button onClick={playISLSequence} disabled={isPlaying} className="flex-1">
                      {isPlaying ? (
                        <>
                          <Pause className="h-4 w-4 mr-2" />
                          Playing...
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 mr-2" />
                          Play ISL Sequence
                        </>
                      )}
                    </Button>
                    <Button onClick={resetAll} variant="outline">
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Reset
                    </Button>
                  </div>

                  {/* Current Video Display */}
                  {conversionResult.isl_sequence[currentVideoIndex] && (
                    <div className="text-center space-y-2">
                      <p className="text-sm font-medium">
                        Currently showing: {conversionResult.isl_sequence[currentVideoIndex].word}
                      </p>
                      <div className="bg-gray-100 rounded-lg p-8 text-center">
                        <div className="text-6xl mb-2">🤟</div>
                        <p className="text-sm text-gray-600">
                          {conversionResult.isl_sequence[currentVideoIndex].description}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Video {currentVideoIndex + 1} of {conversionResult.isl_sequence.length}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>How to Use</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal list-inside space-y-2 text-sm">
              <li>Choose either speech input (click "Start Recording") or text input</li>
              <li>For speech: speak clearly and click "Stop Recording" when done</li>
              <li>For text: type your message in the text area</li>
              <li>Click "Convert to ISL" to see the sign language translation</li>
              <li>Click "Play ISL Sequence" to see the signs in order</li>
              <li>Green badges show available signs, red badges show missing signs</li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// ISL conversion logic (simplified version of the Python backend)
async function convertTextToISL(text: string): Promise<ConversionResult> {
  // Simulate the ISL conversion logic from the Python backend
  const islVideoDatabase: Record<string, ISLVideo> = {
    hello: {
      id: "hello",
      word: "hello",
      videoUrl: "https://www.youtube.com/embed/gSoXECyR_-s",
      type: "youtube",
      duration: 2500,
      description: "Greeting gesture with raised hand",
    },
    how: {
      id: "how",
      word: "how",
      videoUrl: "/videos/how.mp4",
      type: "local",
      duration: 2000,
      description: "How sign",
    },
    are: {
      id: "are",
      word: "are",
      videoUrl: "/videos/are.mp4",
      type: "local",
      duration: 1500,
      description: "Are sign",
    },
    you: {
      id: "you",
      word: "you",
      videoUrl: "/videos/you.mp4",
      type: "local",
      duration: 1800,
      description: "You sign",
    },
    what: {
      id: "what",
      word: "what",
      videoUrl: "/videos/what.mp4",
      type: "local",
      duration: 2200,
      description: "What sign",
    },
    name: {
      id: "name",
      word: "name",
      videoUrl: "/videos/name.mp4",
      type: "local",
      duration: 1900,
      description: "Name sign",
    },
    your: {
      id: "your",
      word: "your",
      videoUrl: "/videos/your.mp4",
      type: "local",
      duration: 1700,
      description: "Your sign",
    },
    good: {
      id: "good",
      word: "good",
      videoUrl: "/videos/good.mp4",
      type: "local",
      duration: 1600,
      description: "Good sign",
    },
    morning: {
      id: "morning",
      word: "morning",
      videoUrl: "/videos/morning.mp4",
      type: "local",
      duration: 2100,
      description: "Morning sign",
    },
    thank: {
      id: "thank",
      word: "thank",
      videoUrl: "/videos/thank.mp4",
      type: "local",
      duration: 1800,
      description: "Thank you sign",
    },
    please: {
      id: "please",
      word: "please",
      videoUrl: "/videos/please.mp4",
      type: "local",
      duration: 1600,
      description: "Please sign",
    },
    yes: {
      id: "yes",
      word: "yes",
      videoUrl: "/videos/yes.mp4",
      type: "local",
      duration: 1200,
      description: "Yes sign",
    },
    no: {
      id: "no",
      word: "no",
      videoUrl: "/videos/no.mp4",
      type: "local",
      duration: 1300,
      description: "No sign",
    },
  }

  // Convert English to ISL grammar (simplified version)
  function islGrammarConvert(englishText: string): { islSentence: string; tokens: string[] } {
    const normalizedText = englishText.toLowerCase().trim()

    // Handle common phrases
    if (normalizedText.includes("what is your name")) {
      return { islSentence: "your name what", tokens: ["your", "name", "what"] }
    }
    if (normalizedText.includes("how are you")) {
      return { islSentence: "you how", tokens: ["you", "how"] }
    }
    if (normalizedText.includes("good morning")) {
      return { islSentence: "morning good", tokens: ["morning", "good"] }
    }
    if (normalizedText.includes("thank you")) {
      return { islSentence: "thank", tokens: ["thank"] }
    }

    // Remove filler words
    const fillerWords = new Set(["is", "am", "are", "the", "a", "an", "to", "of", "do", "does", "did", "will", "shall"])
    const words = normalizedText.match(/\b\w+\b/g) || []
    const filteredWords = words.filter((word) => !fillerWords.has(word))

    return { islSentence: filteredWords.join(" "), tokens: filteredWords }
  }

  const { islSentence, tokens } = islGrammarConvert(text)

  // Map tokens to videos
  const islSequence: ISLVideo[] = []
  const missingTokens: string[] = []

  tokens.forEach((token) => {
    const video = islVideoDatabase[token.toLowerCase()]
    if (video) {
      islSequence.push(video)
    } else {
      missingTokens.push(token)
    }
  })

  return {
    success: true,
    text: text,
    isl_sentence: islSentence,
    isl_tokens: tokens,
    isl_sequence: islSequence,
    missing_tokens: missingTokens,
    word_count: tokens.length,
    video_count: islSequence.length,
  }
}
