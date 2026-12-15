import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/admin/PageHeader';
import Button from '../../components/Button';
import * as assignmentApi from '../../api/assignmentApi';
import FileUpload from '../../components/FileUpload';
import UploadProgress from '../../components/UploadProgress';
import { useContext } from 'react';
import { ToastContext } from '../../context/alerts';

export default function AssignmentForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [files, setFiles] = useState([]);

  const [uploadPercent] = useState(null);
  const { show } = useContext(ToastContext);

  useEffect(() => {
    if (!id) return;
    assignmentApi
      .getAssignment(id)
      .then((res) => {
        const data = res.data.data;
        setTitle(data.title || '');
        setDescription(data.description || '');
        setDueDate(data.dueDate ? data.dueDate.split('T')[0] : '');
      })
      .catch(() => {});
  }, [id]);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const form = new FormData();
      form.append('title', title);
      form.append('description', description);
      form.append('dueDate', dueDate);
      files.forEach((f) => form.append('files', f));

      if (id) {
        await assignmentApi.updateAssignment(id, form);
        show('Assignment updated', 'success');
      } else {
        await assignmentApi.createAssignment(form);
        show('Assignment created', 'success');
      }
      setTimeout(() => navigate('/trainer/assignments'), 500);
    } catch {
      show('Save failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={id ? 'Edit Assignment' : 'New Assignment'}
        actions={<Button onClick={() => navigate('/trainer/assignments')}>Back</Button>}
      />
      <div className="admin-card" style={{ maxWidth: 780 }}>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 12 }}>
            <label>Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: '100%' }} />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Due date</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Files</label>
            <FileUpload onFilesChange={setFiles} multiple={true} overallPercent={uploadPercent} />
            <UploadProgress percent={uploadPercent} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? 'Saving…' : 'Save'}
            </Button>
            <Button onClick={() => navigate('/trainer/assignments')}>Cancel</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
