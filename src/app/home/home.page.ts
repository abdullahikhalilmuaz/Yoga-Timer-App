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

  setDuration = 10;

  isRunning = false;
  startTimestamp = 0;
  pausedElapsed = 0;

  private gongPlayed = false;
  private audio = new Audio('assets/gong.mp3');
  private intervalId: any = null;

  private startX = 0;
  private startY = 0;

  constructor(private cdr: ChangeDetectorRef, private ngZone: NgZone) {}

  get elapsedSeconds(): number {
    if (!this.isRunning) return this.pausedElapsed;
    return (
      this.pausedElapsed + Math.floor((Date.now() - this.startTimestamp) / 1000)
    );
  }

  get remainingSeconds(): number {
    return this.setDuration - this.elapsedSeconds;
  }

  get mainDisplay(): string {
    const s = this.remainingSeconds;
    return s >= 0 ? this.formatTime(s) : `+${this.formatTime(-s)}`;
  }

  get elapsedDisplay(): string {
    return this.formatTime(this.elapsedSeconds);
  }

  toggleStartPause() {
    if (this.isRunning) this.pause();
    else this.start();
  }

  start() {
    this.isRunning = true;
    this.startTimestamp = Date.now();
    this.gongPlayed = false;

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

  pause() {
    this.pausedElapsed = this.elapsedSeconds;
    this.isRunning = false;
    clearInterval(this.intervalId);
    this.cdr.markForCheck();
  }

  onPointerDown(event: PointerEvent) {
    this.startX = event.clientX;
    this.startY = event.clientY;
    this.currentY = event.clientY;
    this.swipeHandled = false;
    
    this.pressTimeout = setTimeout(() => {
      this.pressTimeout = null;
      this.swipeHandled = true;
      this.reset();
    }, 800);
  }

  onPointerUp(event: PointerEvent) {

    if (this.isRunning) return;

    const deltaY = event.clientY - this.startY;
    if (Math.abs(deltaY) < 20) return;

    const direction = deltaY < 0 ? 1 : -1;
    const width = window.innerWidth;

    if (event.clientX < width / 2) {
      this.setDuration = Math.max(0, this.setDuration + direction * 60);
    } else {
      // to adjast the second
      let secs = this.setDuration % 60;
      const mins = Math.floor(this.setDuration / 60);

      secs += direction * 10;

      if (secs >= 60) secs -= 60;
      if (secs < 0) secs += 60;

      this.setDuration = mins * 60 + secs;
    }
    this.cdr.markForCheck();
  }

  private formatTime(totalSeconds: number): string {
    const s = Math.abs(Math.floor(totalSeconds));
    const minutes = Math.floor(s / 60);
    const seconds = s % 60;
    return `${this.pad(minutes)}:${this.pad(seconds)}`;
  }

  private pad(value: number): string {
    return value < 10 ? `0${value}` : `${value}`;
  }

  ngOnDestroy() {
    clearInterval(this.intervalId);
  }
}