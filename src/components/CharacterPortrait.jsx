export default function CharacterPortrait({ character, className = '', alt = '' }) {
  return (
    <img
      className={`character-portrait ${className}`}
      src={`/assets/characters/${character.id}_${character.name.toLowerCase()}.jpg`}
      alt={alt}
    />
  );
}
