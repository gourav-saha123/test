import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, Brain, Zap, Target } from 'lucide-react';

const LandingPage = () => {
  return (
    <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <div style={{ 
          display: 'inline-flex', 
          alignItems: 'center', 
          gap: '8px', 
          padding: '8px 16px', 
          background: 'rgba(99, 102, 241, 0.1)', 
          borderRadius: '20px',
          color: 'var(--primary)',
          fontSize: '0.9rem',
          fontWeight: 'bold',
          marginBottom: '24px'
        }}>
          <Sparkles size={16} /> Revolutionary AI Learning
        </div>
        <h1 style={{ fontSize: '4.5rem', fontWeight: '900', marginBottom: '24px', lineHeight: '1.1' }}>
          Master Any Skill with <span style={{ color: 'var(--primary)' }}>AI Tutoring</span>
        </h1>
        <p style={{ fontSize: '1.25rem', color: 'var(--text-muted)', maxWidth: '700px', margin: '0 auto 40px', lineHeight: '1.6' }}>
          The world's first learning platform that tracks your confusion in real-time and adapts its teaching style to your unique needs.
        </p>
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
          <Link to="/auth" className="btn btn-primary" style={{ padding: '16px 32px', fontSize: '1.1rem' }}>Get Started Free</Link>
          <button className="btn premium-glass" style={{ padding: '16px 32px', color: 'white' }}>See How it Works</button>
        </div>
      </motion.div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
        gap: '24px', 
        marginTop: '100px',
        textAlign: 'left'
      }}>
        {[
          { icon: <Brain />, title: 'Confusion Tracking', desc: 'Our AI tracks your behavioral signals to detect when you are struggling.' },
          { icon: <Zap />, title: 'Adaptive Lessons', desc: 'Lessons change dynamically based on your real-time understanding.' },
          { icon: <Target />, title: 'Custom Roadmaps', desc: 'Generate complete learning paths for any topic in seconds.' }
        ].map((feat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 * i }}
            className="premium-glass" 
            style={{ padding: '32px' }}
          >
            <div style={{ color: 'var(--primary)', marginBottom: '16px' }}>{feat.icon}</div>
            <h3 style={{ marginBottom: '12px' }}>{feat.title}</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>{feat.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default LandingPage;
