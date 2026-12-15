import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/admin/PageHeader';
import Button from '../../components/Button';
import FileUpload from '../../components/FileUpload';
import * as studyApi from '../../api/studyMaterialApi';
import UploadProgress from '../../components/UploadProgress';
import { useContext } from 'react';
import { ToastContext } from '../../context/alerts';

export default function StudyMaterialForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);
  const [uploadPercent] = useState(null);
  const { show } = useContext(ToastContext);

  useEffect(() => {
    if (!id) return;
    studyApi
      .getMaterial(id)
      .then((r) => {
        const data = r.data.data;
        setTitle(data.title || '');
        setDescription(data.description || '');
      })
      .catch(() => {});
  }, [id]);

  async function handleSubmit(e) {
    e.preventDefault();
    const form = new FormData();
    form.append('title', title);
    form.append('description', description);
    files.forEach((f) => form.append('files', f));
    try {
      if (id) {
        await studyApi.updateMaterial(id, form);
        show('Material updated', 'success');
      } else {
        await studyApi.uploadMaterial(form);
        show('Material uploaded', 'success');
      }
      navigate('/trainer/study-materials');
    } catch {
      show('Upload failed', 'error');
    }
  }

  return (
    <div>
      <PageHeader
        title={id ? 'Edit Material' : 'Upload Material'}
        actions={<Button onClick={() => navigate('/trainer/study-materials')}>Back</Button>}
      />
      <div className="admin-card" style={{ maxWidth: 760 }}>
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
            <label>Files</label>
            <FileUpload onFilesChange={setFiles} multiple={true} overallPercent={uploadPercent} />
            <UploadProgress percent={uploadPercent} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button type="submit" variant="primary">
              Save
            </Button>
            <Button onClick={() => navigate(-1)}>Cancel</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
