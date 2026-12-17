import type { MusicTrack } from '@/lib/types';

export function albumKey(track: MusicTrack): string {
  const album = track.album?.trim();

  if (!album) {
    return `track:${track.id}`;
  }

  const artist = track.artist?.trim() ?? '';

  return `${artist}\u0000${album}`;
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(
      Math.random() * (index + 1)
    );

    [items[index], items[randomIndex]] = [
      items[randomIndex],
      items[index]
    ];
  }

  return items;
}

export function buildRandomQueue(
  tracks: MusicTrack[],
  first: MusicTrack
): MusicTrack[] {
  const groups = new Map<string, MusicTrack[]>();
  let remaining = tracks.length;

  for (const track of tracks) {
    if (track.id === first.id) {
      remaining -= 1;
      continue;
    }

    const key = albumKey(track);
    const group = groups.get(key);

    if (group) {
      group.push(track);
    } else {
      groups.set(key, [track]);
    }
  }

  const groupList = Array.from(groups.entries()).map(
    ([key, groupTracks]) => {
      shuffleInPlace(groupTracks);
      return {
        key,
        tracks: groupTracks
      };
    }
  );

  const queue: MusicTrack[] = [first];
  let lastKey = albumKey(first);

  while (remaining > 0) {
    let totalWeight = 0;
    let fallbackIndex = -1;

    for (
      let index = 0;
      index < groupList.length;
      index += 1
    ) {
      const group = groupList[index];

      if (group.tracks.length === 0) {
        continue;
      }

      if (fallbackIndex === -1) {
        fallbackIndex = index;
      }

      if (group.key !== lastKey) {
        totalWeight += group.tracks.length;
      }
    }

    let selectedIndex = -1;

    if (totalWeight > 0) {
      let target = Math.random() * totalWeight;

      for (
        let index = 0;
        index < groupList.length;
        index += 1
      ) {
        const group = groupList[index];

        if (
          group.tracks.length === 0 ||
          group.key === lastKey
        ) {
          continue;
        }

        target -= group.tracks.length;

        if (target <= 0) {
          selectedIndex = index;
          break;
        }
      }
    }

    if (selectedIndex === -1) {
      selectedIndex = fallbackIndex;
    }

    if (selectedIndex === -1) {
      break;
    }

    const group = groupList[selectedIndex];
    const trackIndex = Math.floor(
      Math.random() * group.tracks.length
    );
    const [nextTrack] = group.tracks.splice(trackIndex, 1);

    queue.push(nextTrack);
    lastKey = group.key;
    remaining -= 1;
  }

  return queue;
}
