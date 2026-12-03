import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Reveal } from '../../directives/reveal';

@Component({
  selector: 'app-lookbook-banner',
  imports: [RouterLink, Reveal],
  templateUrl: './lookbook-banner.html',
  styleUrl: './lookbook-banner.scss',
})
export class LookbookBanner {
  // editorial pair: the wedding couple shot + a silk saree portrait
  mainImage = 'https://vjvnow.com/cdn/shop/files/VJV-RSW-33-4_27ec2f9c-4997-4ee1-bb13-7f48ac6e68d7.jpg?v=1766011773&width=1200';
  sideImage = 'https://thesaffronhouse.com/cdn/shop/files/IMG_8088.jpg?v=1729253617&width=832';

  failed = signal<Set<string>>(new Set());

  onImgError(key: string): void {
    this.failed.update(set => new Set(set).add(key));
  }
}
