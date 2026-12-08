import { inHarbour, onCoastalRoad } from './harbour.js';

// Gameplay decisions stay separate from the shared audio graph and mixer.
export class Soundscape {
  constructor(game){this.game=game;this.audio=game.audio;this.distance=0;}
  setVolume(){this.audio.setVolume();}
  resume(){this.audio.setScene('game');this.zone();}
  pause(){this.audio.setScene('pause');}
  prepareCinematic(){this.audio.unlock();}
  enterCinematic(){this.audio.setScene('afk');this.zone();}
  leaveCinematic(){this.audio.setScene('game');this.zone();}
  updateMix(){this.audio.setListener(this.game.cinematic?.active?this.game.cinematic.camera:this.game.camera);}
  zone(){const {x,z}=this.game.pos;this.audio.setZone(inHarbour(x,z)||onCoastalRoad(x,z)||z < -45);}
  update(distance,grounded,sprint){
    this.zone();if(!grounded){this.distance=0;return;}
    this.distance+=distance;if(this.distance<(sprint?2.5:1.8))return;this.distance=0;
    const {x,z}=this.game.pos;const road=(Math.abs(x-1)<5&&z<22&&z>-50)||onCoastalRoad(x,z)||inHarbour(x,z);
    this.audio.play(road?'concrete':'grass',{gain:this.game.crouch ? .12 : sprint ? .26 : .20,rate:.95+Math.random()*.1});
  }
  destroy(){this.audio.setScene('menu');}
}
