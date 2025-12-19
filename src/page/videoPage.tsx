import { useEffect, useState} from 'react';
import { fetchVideos } from '../api/videoApi';
import type { Video } from '../interface/videoModel';
import VideoPlayer from '../component/videoPlay';

const BASE_URL = 'http://localhost:3000';


const VideoPage = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadVideos = async () => {
      try {
        const data = await fetchVideos();
        setVideos(data);
      } catch {
        setError('Failed to load videos');
      } finally {
        setLoading(false);
      }
    };

    loadVideos();
  }, []);



  if (loading) return <p>Loading videos...</p>;
  if (error) return <p>{error}</p>;

  return (
    <div>
      <h2>Video List</h2>

      {videos.map((video) => (
        <div key={video._id} style={{ marginBottom: 40 }}>
          <h3>{video.title}</h3>
          <p>{video.description}</p>

          {/* USE CUSTOM PLAYER */}
          <VideoPlayer
            baseUrl={BASE_URL}
            videoUrl={video.video_url} // master.m3u8
            thumbnail={video.thumbnails_img}
          />
        </div>
      ))}
    </div>
  );
};

export default VideoPage;
