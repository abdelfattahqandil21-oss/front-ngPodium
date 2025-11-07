import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Router, NavigationStart, NavigationEnd, NavigationCancel, NavigationError, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { PostsService } from './core/services/posts.service';
import { LoaderService } from './core/services/loader.service';
import { LoaderComponent } from './shared/components/loader/loader.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, LoaderComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class App implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly posts = inject(PostsService);
  private readonly loader = inject(LoaderService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    this.posts.count().subscribe((count) => {
      console.log(count);
    });

    // Show loader on navigation start
    this.router.events
      .pipe(filter(event => event instanceof NavigationStart))
      .subscribe(() => this.loader.show());

    // Hide loader on navigation end/cancel/error
    this.router.events
      .pipe(
        filter(
          event =>
            event instanceof NavigationEnd ||
            event instanceof NavigationCancel ||
            event instanceof NavigationError
        )
      )
      .subscribe(() => this.loader.hide());
  }
}
