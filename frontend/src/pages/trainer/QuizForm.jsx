import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/admin/PageHeader';
import Button from '../../components/Button';
import * as quizApi from '../../api/trainerQuizApi';
import * as trainerBatchApi from '../../api/trainerBatchApi';
import { ToastContext } from '../../context/alerts';

const difficulties = ['EASY', 'MEDIUM', 'HARD'];
const questionTypes = ['MCQ', 'TRUE_FALSE', 'MULTIPLE_SELECT', 'FILL_BLANK', 'SHORT_ANSWER'];

export default function QuizForm() {
  const navigate = useNavigate();
  const { show } = useContext(ToastContext);
  const [batches, setBatches] = useState([]);
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [topic, setTopic] = useState('');
  const [subTopics, setSubTopics] = useState('');
  const [difficulty, setDifficulty] = useState('EASY');
  const [questionCount, setQuestionCount] = useState(5);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [passingPercentage, setPassingPercentage] = useState(50);
  const [batchId, setBatchId] = useState('');
  const [allowedTypes, setAllowedTypes] = useState(['MCQ']);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    trainerBatchApi
      .myBatches()
      .then((res) => setBatches(res.data.data || []))
      .catch(() => {});
  }, []);

  const toggleType = (type) => {
    setAllowedTypes((current) =>
      current.includes(type) ? current.filter((item) => item !== type) : [...current, type],
    );
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);

    const payload = {
      title,
      prompt,
      topic,
      subTopics: subTopics
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      difficulty,
      questionCount: Number(questionCount),
      durationMinutes: Number(durationMinutes),
      passingPercentage: Number(passingPercentage),
      batchId,
      language: 'English',
      questionTypes: allowedTypes,
    };

    try {
      await quizApi.generateQuiz(payload);
      show('Quiz generated successfully', 'success');
      navigate('/trainer/quizzes');
    } catch {
      show('Quiz generation failed. Check required fields.', 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Generate Quiz"
        subtitle="Create a new quiz using AI-generated questions."
        actions={<Button onClick={() => navigate('/trainer/quizzes')}>Back</Button>}
      />
      <div className="admin-card" style={{ maxWidth: 860 }}>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 12 }}>
            <label>Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: '100%' }} />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Prompt</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              style={{ width: '100%' }}
              required
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label>Topic</label>
              <input value={topic} onChange={(e) => setTopic(e.target.value)} required />
            </div>
            <div>
              <label>Sub-topics (comma separated)</label>
              <input value={subTopics} onChange={(e) => setSubTopics(e.target.value)} />
            </div>
          </div>
          <div
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}
          >
            <div>
              <label>Difficulty</label>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                {difficulties.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Question count</label>
              <input
                type="number"
                min="1"
                max="100"
                value={questionCount}
                onChange={(e) => setQuestionCount(e.target.value)}
                required
              />
            </div>
            <div>
              <label>Duration (minutes)</label>
              <input
                type="number"
                min="1"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                required
              />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label>Passing percentage</label>
              <input
                type="number"
                min="0"
                max="100"
                value={passingPercentage}
                onChange={(e) => setPassingPercentage(e.target.value)}
                required
              />
            </div>
            <div>
              <label>Batch</label>
              <select value={batchId} onChange={(e) => setBatchId(e.target.value)} required>
                <option value="">Select batch</option>
                {batches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.name || batch.batchName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Question types</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
              {questionTypes.map((type) => (
                <label key={type} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <input
                    type="checkbox"
                    checked={allowedTypes.includes(type)}
                    onChange={() => toggleType(type)}
                  />
                  {type}
                </label>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? 'Generating…' : 'Generate Quiz'}
            </Button>
            <Button onClick={() => navigate('/trainer/quizzes')}>Cancel</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
