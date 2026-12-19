function safeUser(user) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    bio: user.bio,
    interests: user.interests
  };
}

module.exports = safeUser;
