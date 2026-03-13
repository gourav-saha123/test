import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Sparkles, Brain, MousePointer2, Play } from 'lucide-react';
import api from '../services/api';

const LessonPage = () => {
  const { topic } = useParams();
  const [metrics, setMetrics] = useState({
    mouse: 0,
    scroll: 0,
    read: 0,
    face: 0
  });
  const [showTutor, setShowTutor] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'ai', content: `Hi! I'm your AI Tutor. I'll be monitoring your engagement and confusion levels to help you learn ${topic} better.` }
  ]);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [readingTarget, setReadingTarget] = useState(120); // default
  
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const playerRef = useRef(null);
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const metricsRef = useRef({ 
    mouseMovements: [], 
    scrollBacktracks: 0, 
    lastScrollTop: 0,
    totalReadTime: 0,
    lastTick: Date.now(),
    prevFrameData: null
  });

  // Fetch lesson data & setup reading target
  useEffect(() => {
    const fetchLesson = async () => {
      try {
        const res = await api.get(`/lesson/${encodeURIComponent(topic)}`);
        setLesson(res.data);
        // Set reading target based on explanation length (approx 150 words per minute)
        const wordCount = res.data.explanation?.split(' ').length || 500;
        setReadingTarget(Math.max(30, (wordCount / 150) * 60)); 
      } catch (err) {
        console.error('Error fetching lesson:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLesson();
  }, [topic]);

  // YouTube IFrame API Setup
  useEffect(() => {
    if (!lesson?.videoURL) return;

    // Load API script
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
    }

    // Initialize player when API is ready
    const initPlayer = () => {
      const videoId = lesson.videoURL.split('/').pop().split('?')[0];
      playerRef.current = new window.YT.Player('yt-player', {
        videoId: videoId,
        events: {
          onStateChange: (event) => {
            setIsVideoPlaying(event.data === window.YT.PlayerState.PLAYING);
          }
        }
      });
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      window.onYouTubeIframeAPIReady = initPlayer;
    }

    return () => {
      if (playerRef.current) playerRef.current.destroy();
    };
  }, [lesson]);

  // Behavior Tracking Implementation
  useEffect(() => {
    const handleMouseMove = (e) => {
      const now = Date.now();
      metricsRef.current.mouseMovements.push({ x: e.clientX, y: e.clientY, time: now });
      if (metricsRef.current.mouseMovements.length > 50) metricsRef.current.mouseMovements.shift();
    };

    const handleScroll = () => {
      const st = window.pageYOffset || document.documentElement.scrollTop;
      if (st < metricsRef.current.lastScrollTop - 50) { // small buffer
        metricsRef.current.scrollBacktracks += 1;
      }
      metricsRef.current.lastScrollTop = st <= 0 ? 0 : st;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('scroll', handleScroll);

    // Processing Loop
    const interval = setInterval(() => {
      const now = Date.now();
      const delta = (now - metricsRef.current.lastTick) / 1000;
      metricsRef.current.lastTick = now;

      // 1. Advanced Mouse Hesitation (Variance in speed + direction changes)
      let mouseScore = 0;
      if (metricsRef.current.mouseMovements.length > 10) {
        const moves = metricsRef.current.mouseMovements;
        let speeds = [];
        let deviance = 0;
        
        for (let i = 1; i < moves.length; i++) {
          const d = Math.sqrt(Math.pow(moves[i].x - moves[i-1].x, 2) + Math.pow(moves[i].y - moves[i-1].y, 2));
          const t = moves[i].time - moves[i-1].time;
          if (t > 0) speeds.push(d / t);
        }
        
        const avgSpeed = speeds.reduce((a, b) => a + b, 0) / speeds.length;
        const variance = speeds.reduce((a, b) => a + Math.pow(b - avgSpeed, 2), 0) / speeds.length;
        
        // High variance in speed = uncertain movement
        mouseScore = Math.min(1, Math.sqrt(variance) * 5 + (avgSpeed < 0.2 ? 0.3 : 0));
      }

      // 2. Scroll Backtracks
      const scrollScore = Math.min(1, metricsRef.current.scrollBacktracks / 10);

      // 3. Reading Progress
      if (!isVideoPlaying && !document.hidden) {
        metricsRef.current.totalReadTime += delta;
      }
      const readScore = Math.min(1, metricsRef.current.totalReadTime / readingTarget);

      // 4. Face Motion (Real-time analysis)
      let faceScore = metrics.face;
      if (videoRef.current && canvasRef.current) {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const currentFrame = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        
        if (metricsRef.current.prevFrameData) {
          let diff = 0;
          for (let i = 0; i < currentFrame.length; i += 4) {
             diff += Math.abs(currentFrame[i] - metricsRef.current.prevFrameData[i]);
          }
          const motion = diff / (canvas.width * canvas.height);
          // Scale motion to a 0-1 score (threshold for sitting still vs moving)
          faceScore = Math.min(1, motion / 10); 
        }
        metricsRef.current.prevFrameData = currentFrame;
      }

      setMetrics(prev => ({
        ...prev,
        mouse: mouseScore,
        scroll: scrollScore,
        read: readScore,
        face: faceScore
      }));

    }, 1000);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
      clearInterval(interval);
    };
  }, [isVideoPlaying, readingTarget]);

  // Face Attention (Webcam Stream)
  useEffect(() => {
    let stream = null;
    const startCam = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: 160, height: 120 } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.warn('Webcam sensor blocked');
      }
    };
    startCam();
    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, []);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!input) return;
    const userMsg = { role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    const currentInput = input;
    setInput('');
    
    try {
      const res = await api.post('/tutor/ask', { question: currentInput });
      setMessages(prev => [...prev, { role: 'ai', content: res.data.response }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', content: "Sorry, I'm having trouble connecting right now." }]);
    }
  };



  if (loading) return <div className="container" style={{ padding: '80px', textAlign: 'center' }}><h2>Loading Lesson...</h2></div>;

  return (
    <div className="container" style={{ padding: '32px 20px', display: 'grid', gridTemplateColumns: '1fr 340px', gap: '32px' }}>
      <div className="lesson-content">
        <header style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '2rem', marginBottom: '8px' }}>{topic}</h1>
          <nav style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Roadmap &gt; {topic}</nav>
        </header>

        <div className="premium-glass" style={{ aspectRatio: '16/9', marginBottom: '32px', overflow: 'hidden' }}>
          {lesson?.videoURL ? (
            <div id="yt-player" style={{ width: '100%', height: '100%' }}></div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: '#000', color: 'white' }}>
              <Play size={48} color="var(--primary)" />
            </div>
          )}
        </div>

        {/* Hidden Sensors */}
        <div style={{ display: 'none' }}>
           <video ref={videoRef} autoPlay playsInline muted width="160" height="120" />
           <canvas ref={canvasRef} width="160" height="120" />
        </div>

        <section className="premium-glass" style={{ padding: '32px' }}>
          <h2 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Sparkles color="var(--primary)" /> AI Explanation
          </h2>
          <div style={{ lineHeight: '1.7', color: '#cbd5e1', whiteSpace: 'pre-wrap' }}>
            {lesson?.explanation || 'No explanation available.'}
          </div>
        </section>
      </div>

      <aside>
        <div className="premium-glass" style={{ padding: '24px', marginBottom: '24px', position: 'sticky', top: '100px' }}>
          <h3 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem' }}>
            <Brain size={18} color="var(--accent)" /> Cognitive Sensors
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '24px' }}>
            {[
              { label: 'Mouse Hesitation', value: metrics.mouse, color: 'var(--primary)' },
              { label: 'Scroll Patterns', value: metrics.scroll, color: 'var(--accent)' },
              { label: 'Reading Progress', value: metrics.read, color: 'var(--success)' },
              { label: 'Face Attention', value: metrics.face, color: metrics.face ? 'var(--primary)' : 'var(--danger)' }
            ].map((m, i) => (
              <div key={i}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.75rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{m.label}</span>
                  <span style={{ fontWeight: 'bold' }}>{(m.value * 100).toFixed(0)}%</span>
                </div>
                <div style={{ height: '4px', background: 'rgba(255,255,255,0.05)', borderRadius: '10px', overflow: 'hidden' }}>
                  <motion.div 
                    animate={{ width: `${m.value * 100}%` }}
                    style={{ height: '100%', background: m.color, opacity: 0.8 }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '20px', marginBottom: '24px' }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Aggregate Confusion</span>
                <span style={{ color: (metrics.mouse + metrics.scroll) / 2 > 0.5 ? 'var(--danger)' : 'var(--success)', fontWeight: 'bold' }}>
                  {(((metrics.mouse + metrics.scroll) / 2) * 100).toFixed(0)}%
                </span>
             </div>
             {(metrics.mouse + metrics.scroll) / 2 > 0.5 && (
              <motion.p 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                style={{ fontSize: '0.75rem', color: 'var(--danger)', marginTop: '8px' }}
              >
                Significant hesitation detected.
              </motion.p>
            )}
          </div>

          <button 
            className="btn btn-primary" 
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={() => setShowTutor(true)}
          >
            <MessageSquare size={18} /> Ask AI Tutor
          </button>
        </div>
      </aside>

      {/* Floating AI Tutor */}
      <AnimatePresence>
        {showTutor && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="premium-glass"
            style={{ 
              position: 'fixed', bottom: '32px', right: '32px', 
              width: '360px', height: '500px', zIndex: 2000,
              display: 'flex', flexDirection: 'column', overflow: 'hidden',
              boxShadow: '0 20px 40px rgba(0,0,0,0.4)'
            }}
          >
            <div style={{ padding: '16px', borderBottom: '1px solid var(--glass-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--primary)' }}>
              <span style={{ fontWeight: 'bold' }}>AI Tutor</span>
              <button onClick={() => setShowTutor(false)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {messages.map((m, i) => (
                <div key={i} style={{ 
                  alignSelf: m.role === 'ai' ? 'flex-start' : 'flex-end',
                  background: m.role === 'ai' ? 'rgba(255,255,255,0.05)' : 'var(--primary)',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  maxWidth: '85%',
                  fontSize: '0.9rem'
                }}>
                  {m.content}
                </div>
              ))}
            </div>
            <form onSubmit={handleAsk} style={{ padding: '16px', borderTop: '1px solid var(--glass-border)', display: 'flex', gap: '8px' }}>
              <input 
                style={{ flex: 1, padding: '8px 12px' }} 
                placeholder="Ask anything..." 
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" style={{ padding: '8px' }}>
                <Sparkles size={18} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LessonPage;
