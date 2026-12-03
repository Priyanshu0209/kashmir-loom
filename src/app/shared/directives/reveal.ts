import { Directive, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';

/**
 * Scroll-in animation: the element starts slightly faded/shifted (see the
 * .reveal rules in styles.scss) and animates in the first time it enters
 * the viewport. Pure IntersectionObserver, no library needed.
 */
@Directive({
  selector: '[appReveal]',
})
export class Reveal implements OnInit, OnDestroy {
  private el = inject(ElementRef<HTMLElement>);
  private observer?: IntersectionObserver;

  ngOnInit(): void {
    const node = this.el.nativeElement as HTMLElement;
    node.classList.add('reveal');

    // very old browsers / no JS IO support — just show it
    if (!('IntersectionObserver' in window)) {
      node.classList.add('revealed');
      return;
    }

    this.observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          node.classList.add('revealed');
          this.observer?.unobserve(node); // animate once, then stop watching
        }
      }
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    this.observer.observe(node);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
