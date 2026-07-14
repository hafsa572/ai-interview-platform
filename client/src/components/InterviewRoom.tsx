import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import io, { Socket } from 'socket.io-client';
import Editor from '@monaco-editor/react';
import { Send, LogOut, Video, VideoOff, Mic, MicOff, Code2, Bot } from 'lucide-react';

const SOCKET_SERVER = 'http://localhost:5000';

export default function InterviewRoom() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [code, setCode] = useState('// Write your code here\n');
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<{sender: string, text: string}[]>([]);
  const [isAskingAI, setIsAskingAI] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    const s = io(SOCKET_SERVER);
    setSocket(s);

    s.on('connect', () => {
      s.emit('join-room', id, s.id);
    });

    s.on('code-change', (newCode: string) => {
      setCode(newCode);
    });

    s.on('ai-response', (response: string) => {
      setMessages(prev => [...prev, { sender: 'AI', text: response }]);
      setIsAskingAI(false);
    });

    // Start local video
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((mediaStream) => {
        setStream(mediaStream);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = mediaStream;
        }
      })
      .catch((err) => console.error("Error accessing media devices.", err));

    return () => {
      s.disconnect();
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [id]);

  const handleEditorChange = (value: string | undefined) => {
    const newCode = value || '';
    setCode(newCode);
    socket?.emit('code-change', id, newCode);
  };

  const askAI = () => {
    if (!chatInput.trim() || !socket) return;
    setMessages(prev => [...prev, { sender: 'You', text: chatInput }]);
    setIsAskingAI(true);
    socket.emit('ask-ai', id, chatInput, code);
    setChatInput('');
  };

  const toggleVideo = () => {
    if (stream) {
      stream.getVideoTracks()[0].enabled = !videoEnabled;
      setVideoEnabled(!videoEnabled);
    }
  };

  const toggleAudio = () => {
    if (stream) {
      stream.getAudioTracks()[0].enabled = !audioEnabled;
      setAudioEnabled(!audioEnabled);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-slate-900 text-white">
      {/* Header */}
      <header className="h-14 bg-slate-800 border-b border-slate-700 flex items-center justify-between px-6">
        <div className="flex items-center gap-2">
          <Code2 className="text-blue-500" />
          <h1 className="font-semibold text-lg">AI Interview Pro - Room: {id}</h1>
        </div>
        <button 
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-slate-400 hover:text-red-400 transition-colors"
        >
          <LogOut size={18} />
          Leave Room
        </button>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Editor Area */}
        <div className="flex-1 border-r border-slate-700 flex flex-col">
          <div className="bg-slate-800 px-4 py-2 text-sm text-slate-400 border-b border-slate-700 flex justify-between">
            <span>index.js</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500"></span> Live</span>
          </div>
          <div className="flex-1">
            <Editor
              height="100%"
              defaultLanguage="javascript"
              theme="vs-dark"
              value={code}
              onChange={handleEditorChange}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                wordWrap: 'on',
                padding: { top: 16 }
              }}
            />
          </div>
        </div>

        {/* Right Sidebar (Video & AI Chat) */}
        <div className="w-[400px] bg-slate-800 flex flex-col">
          {/* Video Area */}
          <div className="h-64 bg-slate-900 border-b border-slate-700 relative">
            <video 
              ref={localVideoRef}
              autoPlay 
              muted 
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4">
              <button onClick={toggleAudio} className={`p-3 rounded-full ${audioEnabled ? 'bg-slate-700/80 hover:bg-slate-600' : 'bg-red-500/80 hover:bg-red-600'} backdrop-blur`}>
                {audioEnabled ? <Mic size={20} /> : <MicOff size={20} />}
              </button>
              <button onClick={toggleVideo} className={`p-3 rounded-full ${videoEnabled ? 'bg-slate-700/80 hover:bg-slate-600' : 'bg-red-500/80 hover:bg-red-600'} backdrop-blur`}>
                {videoEnabled ? <Video size={20} /> : <VideoOff size={20} />}
              </button>
            </div>
            {!videoEnabled && (
              <div className="absolute inset-0 bg-slate-800 flex items-center justify-center">
                <VideoOff size={48} className="text-slate-600" />
              </div>
            )}
          </div>

          {/* AI Chat Area */}
          <div className="flex-1 flex flex-col min-h-0">
            <div className="p-4 border-b border-slate-700 flex items-center gap-2 bg-slate-800/50">
              <Bot className="text-emerald-400" />
              <h2 className="font-medium text-emerald-400">AI Interviewer</h2>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && (
                <div className="text-center text-slate-500 mt-10">
                  <Bot size={48} className="mx-auto mb-4 opacity-50" />
                  <p>Ask for a hint, code review, or a new interview question!</p>
                </div>
              )}
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex flex-col ${msg.sender === 'You' ? 'items-end' : 'items-start'}`}>
                  <span className="text-xs text-slate-500 mb-1">{msg.sender}</span>
                  <div className={`p-3 rounded-2xl max-w-[85%] ${
                    msg.sender === 'You' 
                      ? 'bg-blue-600 text-white rounded-tr-none' 
                      : 'bg-slate-700 text-slate-200 rounded-tl-none border border-slate-600'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isAskingAI && (
                <div className="flex flex-col items-start">
                  <span className="text-xs text-slate-500 mb-1">AI</span>
                  <div className="p-3 rounded-2xl bg-slate-700 text-slate-300 rounded-tl-none border border-slate-600 flex items-center gap-2">
                    <span className="animate-pulse w-2 h-2 bg-emerald-400 rounded-full"></span>
                    <span className="animate-pulse w-2 h-2 bg-emerald-400 rounded-full animation-delay-200"></span>
                    <span className="animate-pulse w-2 h-2 bg-emerald-400 rounded-full animation-delay-400"></span>
                  </div>
                </div>
              )}
            </div>
            <div className="p-4 bg-slate-800 border-t border-slate-700">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && askAI()}
                  placeholder="Ask for help..."
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-full px-4 py-2 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                />
                <button 
                  onClick={askAI}
                  disabled={isAskingAI || !chatInput.trim()}
                  className="p-2 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  <Send size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
