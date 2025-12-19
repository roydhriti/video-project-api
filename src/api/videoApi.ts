import api from "./axios";

export const fetchVideos = async () => {
  const response = await api.get('/file'); // GET all videos
  return response.data;
};