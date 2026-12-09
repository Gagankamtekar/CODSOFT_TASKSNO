export default function Avatar({ user, size = 40 }) {
  const style = { width: size, height: size, fontSize: size * 0.38 };
  if (user.photo) {
    return <img src={user.photo} alt={user.name} className="avatar" style={style} />;
  }
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return <span className="avatar" style={style}>{initials}</span>;
}