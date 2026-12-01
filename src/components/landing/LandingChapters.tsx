/**
 * Everything on the landing page below the first screen, as one bundle.
 * See chapters.ts for why it is mounted separately from the opening.
 */

import { useLayoutEffect } from 'react';
import type { DeskObjectId } from './desk/objects';
import PickUp from './sections/PickUp';
import Tangents from './sections/Tangents';
import Level from './sections/Level';
import Archive from './sections/Archive';
import Account from './sections/Account';
import Plans from './sections/Plans';
import Notes from './sections/Notes';
import Morning from './sections/Morning';
import { chaptersMounted } from './chapters';

interface LandingChaptersProps {
  active: DeskObjectId;
  onChoose: (id: DeskObjectId) => void;
  onRegister: () => void;
  onSignIn: () => void;
}

export default function LandingChapters({ active, onChoose, onRegister, onSignIn }: LandingChaptersProps) {
  useLayoutEffect(() => { chaptersMounted(); }, []);
  return (
    <>
      <PickUp active={active} onChoose={onChoose} onRegister={onRegister} />
      <Tangents onRegister={onRegister} />
      <Level onRegister={onRegister} />
      <Archive />
      <Account onRegister={onRegister} />
      <Plans onRegister={onRegister} />
      <Notes />
      <Morning onRegister={onRegister} onSignIn={onSignIn} />
    </>
  );
}
