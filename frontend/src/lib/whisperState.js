export const applyLikeUpdate = (whisper, userId, data) => {
  const prevLikes = whisper.likes || [];
  const prevDislikes = whisper.dislikes || [];
  const addedLike = data.likeCount > (whisper.likeCount ?? prevLikes.length);

  return {
    ...whisper,
    likes: addedLike
      ? [...prevLikes.filter((id) => id !== userId), userId]
      : prevLikes.filter((id) => id !== userId),
    dislikes: prevDislikes.filter((id) => id !== userId),
    likeCount: data.likeCount,
    dislikeCount: data.dislikeCount,
    points: data.points,
  };
};

export const applyDislikeUpdate = (whisper, userId, data) => {
  const prevLikes = whisper.likes || [];
  const prevDislikes = whisper.dislikes || [];
  const addedDislike =
    data.dislikeCount > (whisper.dislikeCount ?? prevDislikes.length);

  return {
    ...whisper,
    likes: prevLikes.filter((id) => id !== userId),
    dislikes: addedDislike
      ? [...prevDislikes.filter((id) => id !== userId), userId]
      : prevDislikes.filter((id) => id !== userId),
    likeCount: data.likeCount,
    dislikeCount: data.dislikeCount,
    points: data.points,
  };
};
