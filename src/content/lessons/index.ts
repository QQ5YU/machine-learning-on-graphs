import type { Lesson } from '../schema';
import { lesson01 } from './lesson-01';
import { lesson02 } from './lesson-02';
import { lesson03 } from './lesson-03';
import { lesson04 } from './lesson-04';
import { lesson05 } from './lesson-05';
import { lesson06 } from './lesson-06';
import { lesson07 } from './lesson-07';
import { lesson08 } from './lesson-08';
import { lesson09 } from './lesson-09';
import { lesson10 } from './lesson-10';
import { lesson11 } from './lesson-11';
import { lesson12 } from './lesson-12';
import { lesson13 } from './lesson-13';
import { lesson14 } from './lesson-14';
import { lesson15 } from './lesson-15';
import { lesson16 } from './lesson-16';
import { lesson17 } from './lesson-17';
import { lesson18 } from './lesson-18';
import { lesson19 } from './lesson-19';
import { lesson20 } from './lesson-20';
import { lesson21 } from './lesson-21';

/**
 * Registry of fully playable lessons. To ship a new lesson:
 * 1. Add `content/lessons/lesson-XX.ts` exporting a `Lesson`.
 * 2. Register it here.
 * 3. Flip its catalog entry to `status: 'playable'`.
 */
export const playableLessons: Record<string, Lesson> = {
  [lesson01.id]: lesson01,
  [lesson02.id]: lesson02,
  [lesson03.id]: lesson03,
  [lesson04.id]: lesson04,
  [lesson05.id]: lesson05,
  [lesson06.id]: lesson06,
  [lesson07.id]: lesson07,
  [lesson08.id]: lesson08,
  [lesson09.id]: lesson09,
  [lesson10.id]: lesson10,
  [lesson11.id]: lesson11,
  [lesson12.id]: lesson12,
  [lesson13.id]: lesson13,
  [lesson14.id]: lesson14,
  [lesson15.id]: lesson15,
  [lesson16.id]: lesson16,
  [lesson17.id]: lesson17,
  [lesson18.id]: lesson18,
  [lesson19.id]: lesson19,
  [lesson20.id]: lesson20,
  [lesson21.id]: lesson21,
};
