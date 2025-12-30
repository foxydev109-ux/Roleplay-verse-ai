import { Component, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { View } from '../../types';

@Component({
  selector: 'app-safety-center',
  imports: [CommonModule],
  templateUrl: './safety-center.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SafetyCenterComponent {
  navigateTo = output<View>();
}