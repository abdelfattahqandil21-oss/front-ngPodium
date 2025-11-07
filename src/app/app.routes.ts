import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./layout/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    loadComponent: () => import('./layout/auth/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'write',
    loadComponent: () => import('./pages/write-post/write-post.page').then((m) => m.WritePostPageComponent),
  },
  {
    path: '',
    loadComponent: () => import('./pages/app/app.page.component').then((m) => m.AppPageComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./layout/blog-feed/blog-feed.component').then((m) => m.BlogFeedComponent),
      },
      {
        path: 'posts/:slug',
        loadComponent: () => import('./layout/post-detail/post-detail.component').then((m) => m.PostDetailComponent),
      },
      {
        path: 'profile',
        loadComponent: () => import('./layout/profile/profile.page.component').then((m) => m.ProfilePageComponent),
      },
      {
        path: 'profile/edit',
        loadComponent: () => import('./layout/profile/profile.edit.component').then((m) => m.ProfileEditComponent),
      },
      {
        path: 'users',
        loadComponent: () => import('./layout/users/users.list.component').then((m) => m.UsersListComponent),
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
