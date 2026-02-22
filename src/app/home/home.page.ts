import {
  Component,
  OnDestroy,
  NgZone,
  ChangeDetectorRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [IonContent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage implements OnDestroy {

  setDuration = 60; // default 1 minute

  isRunning = false;
  startTimestamp = 0;
  pausedElapsed = 0;

  private gongPlayed = false;
  private audio = new Audio('assets/gong.mp3');
  private intervalId: any = null;

  // swipe tracking
  private startY = 0;

  constructor(private cdr: ChangeDetectorRef, private ngZone: NgZone) {}

  get elapsedSeconds(): number {
    if (!this.isRunning) return this.pausedElapsed;
    return (
      this.pausedElapsed +
      Math.floor((Date.now() - this.startTimestamp) / 1000)
    );
  }

  get remainingSeconds(): number {
    return this.setDuration - this.elapsedSeconds;
  }

  get display(): string {
    return this.formatTime(Math.max(0, this.remainingSeconds));
  }


  toggleStartPause() {
    this.isRunning ? this.pause() : this.start();
  }

  private start() {
    this.isRunning = true;
    this.startTimestamp = Date.now();

    this.ngZone.runOutsideAngular(() => {
      this.intervalId = setInterval(() => {

        if (this.remainingSeconds <= 0 && !this.gongPlayed) {
          this.gongPlayed = true;
          this.audio.currentTime = 0;
          this.audio.play().catch(() => {});
        }

        this.ngZone.run(() => this.cdr.markForCheck());
      }, 250);
    });
  }

  private pause() {
    this.pausedElapsed = this.elapsedSeconds;
    this.isRunning = false;
    clearInterval(this.intervalId);
    this.cdr.markForCheck();
  }


  onPointerDown(event: PointerEvent) {
    this.startY = event.clientY;
  }

  onPointerUp(event: PointerEvent) {
    if (this.isRunning) return; // no changes while running

    const deltaY = event.clientY - this.startY;

    if (Math.abs(deltaY) < 20) return;

    const direction = deltaY < 0 ? 1 : -1; // swipe up = increase

    const width = window.innerWidth;

    if (event.clientX < width / 2) {
      // LEFT SIDE → adjust minutes
      this.setDuration = Math.max(0, this.setDuration + direction * 60);
    } else {
      // RIGHT SIDE → adjust seconds
      let minutes = Math.floor(this.setDuration / 60);
      let seconds = this.setDuration % 60;

      seconds += direction * 10;

      if (seconds >= 60) {
        seconds -= 60;
        minutes += 1;
      }

      if (seconds < 0) {
        seconds += 60;
        minutes = Math.max(0, minutes - 1);
      }

      this.setDuration = minutes * 60 + seconds;
    }

    this.cdr.markForCheck();
  }

  private formatTime(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${this.pad(minutes)}:${this.pad(seconds)}`;
  }

  private pad(value: number): string {
    return value < 10 ? `0${value}` : `${value}`;
  }

  ngOnDestroy() {
    clearInterval(this.intervalId);
  }
}