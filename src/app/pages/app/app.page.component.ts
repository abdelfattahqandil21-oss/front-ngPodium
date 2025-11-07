import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BlogHeaderComponent } from '../../layout/blog-header/blog-header.component';
@Component({
  selector: 'ngpodium-app-page',
  imports: [RouterOutlet, BlogHeaderComponent],
  templateUrl: './app.page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppPageComponent {

}
