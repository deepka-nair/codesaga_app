import { CHARACTERS } from '../data/characterSprites';
import CharacterPortrait from './CharacterPortrait';

export default function PortraitPicker({ selected, onSelect }) {
  return (
    <div className="portrait-picker" aria-label="Choose your profile portrait">
      {CHARACTERS.map(character => (
        <button key={character.id} type="button" aria-pressed={character.id === selected}
          style={{ '--portrait-accent': character.color }} onClick={() => onSelect(character.id)}>
          <CharacterPortrait character={character} />
          <span>{character.name}</span>
        </button>
      ))}
    </div>
  );
}
