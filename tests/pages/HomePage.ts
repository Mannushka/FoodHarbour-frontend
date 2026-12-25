import { Locator, Page } from "@playwright/test";

export class HomePage {
  readonly page: Page;
  readonly imageCarousel: Locator;
  readonly carouselSlide: Locator;
  readonly carouselActiveSlide: Locator;
  readonly recentActivityHeading: Locator;
  readonly reviewCardsContainer: Locator;
  readonly reviewCards: Locator;
  readonly paginationContainer: Locator;
  readonly paginationNumberedPageButtons: Locator;
  readonly reviewPhotosLightbox: Locator;
  readonly activeReviewPhoto: Locator;
  readonly lightboxToolbar;

  reviewCardByRestaurant(restaurantName: string, author: string): Locator {
    return this.reviewCardsContainer.locator(".review-card", {
      hasText: `${author} created a review for ${restaurantName}`,
    });
  }
  imagesInReviewCard(card: Locator): Locator {
    return card.locator(".images-container").getByRole("img");
  }

  carouselButton(buttonName: "Next" | "Previous"): Locator {
    return this.imageCarousel.getByRole("button", { name: buttonName });
  }
  reviewText(card: Locator, textSnippet: string): Locator {
    return card.getByText(textSnippet);
  }

  reviewCardButton(
    card: Locator,
    buttonName: "Show more..." | "Show less",
  ): Locator {
    return card.getByRole("button", { name: buttonName });
  }

  restaurantLink(card: Locator, restaurantName: string): Locator {
    return card.getByRole("link", { name: restaurantName });
  }

  starRating(card: Locator): Locator {
    return card.getByRole("img", { name: /Rating:/ });
  }

  paginationNumberedPageButton(pageNumber: number): Locator {
    return this.paginationContainer.getByRole("button", {
      name: new RegExp(`^Page ${pageNumber}(?: is your current page)?$`),
    });
  }
  paginationPrevNextButton(name: string): Locator {
    return this.paginationContainer.getByRole("button", { name: name });
  }
  lightboxPrevNextButton(name: "Previous" | "Next"): Locator {
    return this.reviewPhotosLightbox.getByRole("button", {
      name: name,
      exact: true,
    });
  }

  lightboxToolbarButtons(name: string): Locator {
    return this.lightboxToolbar.getByRole("button", { name: name });
  }

  constructor(page: Page) {
    this.page = page;
    this.imageCarousel = page.getByRole("region", { name: "Image Carousel" });

    this.carouselSlide = this.imageCarousel.locator(".yarl__slide_current");

    this.carouselActiveSlide = this.carouselSlide.getByRole("img");

    this.recentActivityHeading = page.getByRole("heading", {
      level: 2,
      name: "Recent activity",
      exact: true,
    });
    this.reviewCardsContainer = page.locator(".all-reviews-container");
    this.reviewCards = this.reviewCardsContainer.locator(".review-card");

    this.paginationContainer = page.getByRole("navigation", {
      name: "Pagination",
    });

    this.paginationNumberedPageButtons = this.paginationContainer.getByRole(
      "button",
      { name: new RegExp(/^Page \d+(?: is your current page)?$/) },
    );

    this.reviewPhotosLightbox = page.locator(".yarl__root.yarl__portal_open");
    this.activeReviewPhoto = this.reviewPhotosLightbox.locator(
      ".yarl__slide_current img.yarl__slide_image",
    );
    this.lightboxToolbar = this.reviewPhotosLightbox.locator(".yarl__toolbar");
  }

  async navigateToHomePage() {
    await this.page.goto("/");
  }
}
