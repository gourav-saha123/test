import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Map, ChevronRight, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const Dashboard = () => {
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [roadmap, setRoadmap] = useState(null);
  const navigate = useNavigate();

  const handleGenerate = async () => {
    if (!topic) return;
    setLoading(true);
    try {
      const res = await api.post('/roadmap/generate', { topic });
      setRoadmap(res.data);
    } catch (err) {
      console.error('Error generating roadmap:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '40px 20px' }}>
      <header style={{ marginBottom: '48px' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '12px' }}>What do you want to learn?</h1>
        <div style={{ display: 'flex', gap: '12px', maxWidth: '600px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} size={20} />
            <input 
              style={{ width: '100%', paddingLeft: '44px' }}
              placeholder="Enter a topic (e.g. Quantum Physics, Web Dev)" 
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>
          <button className="btn btn-primary" onClick={handleGenerate} disabled={loading}>
            {loading ? 'Generating...' : 'Build Roadmap'}
          </button>
        </div>
      </header>

      {roadmap && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="roadmap-grid">
          <div className="premium-glass" style={{ padding: '24px', marginBottom: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
              <div style={{ padding: '8px', background: 'rgba(99, 102, 241, 0.1)', borderRadius: '12px' }}>
                <Map color="var(--primary)" />
              </div>
              <h2 style={{ fontSize: '1.5rem' }}>Your Learning Journey: {roadmap.topic}</h2>
            </div>

            <div style={{ display: 'grid', gap: '24px' }}>
              {roadmap.chapters.map((chapter, i) => (
                <div key={i} style={{ padding: '20px', border: '1px solid var(--glass-border)', borderRadius: '12px' }}>
                  <h3 style={{ marginBottom: '16px', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '0.8rem', opacity: 0.6 }}>0{i+1}</span> {chapter.title}
                  </h3>
                  <div style={{ display: 'grid', gap: '12px' }}>
                    {chapter.subtopics.map((sub, j) => (
                      <div 
                        key={j} 
                        onClick={() => navigate(`/lesson/${encodeURIComponent(sub)}`)}
                        style={{ 
                          padding: '12px 16px', 
                          background: 'rgba(255,255,255,0.03)', 
                          borderRadius: '8px', 
                          display: 'flex', 
                          justifyContent: 'space-between',
                          cursor: 'pointer',
                          transition: 'background 0.2s'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                      >
                        <span>{sub}</span>
                        <Play size={16} color="var(--primary)" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Dashboard;
