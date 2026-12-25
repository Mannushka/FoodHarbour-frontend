import { test, expect, type Locator } from "@playwright/test";
import { HomePage } from "./pages/HomePage";
import {
  FIRST_IMAGE_ALT,
  SECOND_IMAGE_ALT,
  THIRD_IMAGE_ALT,
} from "../src/constants";
import {
  PAGE_ONE_REVIEWS,
  PAGE_TWO_REVIEWS,
  type ReviewFixtureEntry,
} from "./fixtures/reviewCardContentTestData";

const carouselSlideNavigationCases = [
  { button: "Next", clicks: 0, expectedAlt: FIRST_IMAGE_ALT },
  { button: "Next", clicks: 1, expectedAlt: SECOND_IMAGE_ALT },
  { button: "Next", clicks: 2, expectedAlt: THIRD_IMAGE_ALT },
  { button: "Previous", clicks: 0, expectedAlt: FIRST_IMAGE_ALT },
  { button: "Previous", clicks: 1, expectedAlt: THIRD_IMAGE_ALT },
  { button: "Previous", clicks: 2, expectedAlt: SECOND_IMAGE_ALT },
] as const;
const PAGE_NUMBERS = [1, 2];
const reviewPages = [
  { pageNum: 1, reviews: PAGE_ONE_REVIEWS },
  { pageNum: 2, reviews: PAGE_TWO_REVIEWS },
];
const reviewsOnPageOne = PAGE_ONE_REVIEWS;
const reviewsOnPageTwo = PAGE_TWO_REVIEWS;
const longReviews = reviewsOnPageOne.filter((review) => review.isLong);
const shortReviews = reviewsOnPageOne.filter((review) => !review.isLong);

test.describe("homepage rendering", () => {
  let homePage: HomePage;

  const assertReviewCardsMatch = async (
    reviews: ReviewFixtureEntry[],
  ): Promise<void> => {
    for (const review of reviews) {
      const reviewCard = homePage.reviewCardByRestaurant(
        review.restaurant,
        review.author,
      );

      await expect(reviewCard).toContainText(
        `${review.author} created a review for ${review.restaurant}`,
      );
      await expect(homePage.starRating(reviewCard)).toHaveAccessibleName(
        `Rating: ${review.rating} out of 5`,
      );
      await expect(reviewCard).toContainText(review.textSnippet);
      await expect(homePage.imagesInReviewCard(reviewCard)).toHaveCount(
        review.photoCount,
      );
    }
  };

  test.beforeEach(async ({ page }) => {
    homePage = new HomePage(page);
    await homePage.navigateToHomePage();
  });

  test("homepage has correct title", async ({ page }) => {
    await expect(page).toHaveTitle(/Food Harbour/);
  });
  test("imageCarousel is visible on homepage", async () => {
    await expect(homePage.imageCarousel).toBeVisible();
  });

  for (const { button, clicks, expectedAlt } of carouselSlideNavigationCases) {
    test(`"${expectedAlt}" becomes visible after ${clicks} ${button} button clicks`, async () => {
      const navButton = homePage.carouselButton(button);
      for (let i = 0; i < clicks; i++) {
        await navButton.click();
      }

      await expect(homePage.carouselActiveSlide).toHaveAccessibleName(
        expectedAlt,
      );
    });
  }

  test("recent activities heading is rendered correctly", async () => {
    await expect(homePage.recentActivityHeading).toBeVisible();
  });

  // need to test if all the review cards are rendered correctly, there 9 review cards on one page, so 9 is the maximum number of review cards that can be rendered on one page, so we can test if the number of review cards is less than or equal to 9

  test("recent activity page 1: 9 review cards render with author, rating, text and photos", async () => {
    await expect(homePage.reviewCards).toHaveCount(9);
    await assertReviewCardsMatch(reviewsOnPageOne);
  });

  test("clicking 'Show more' expands the review card and changes the button text to 'Show less' and vice versa", async () => {
    for (const review of longReviews) {
      const reviewCard = homePage.reviewCardByRestaurant(
        review.restaurant,
        review.author,
      );
      await homePage.reviewCardButton(reviewCard, "Show more...").click();
      await expect(
        homePage.reviewCardButton(reviewCard, "Show less"),
      ).toBeVisible();
      await expect(
        homePage.reviewText(reviewCard, review.textSnippet),
      ).toHaveClass(/review-text-expanded/);

      await homePage.reviewCardButton(reviewCard, "Show less").click();
      await expect(
        homePage.reviewCardButton(reviewCard, "Show more..."),
      ).toBeVisible();
      await expect(
        homePage.reviewText(reviewCard, review.textSnippet),
      ).toHaveClass(/review-text-not-expanded/);
    }
  });

  // short reviews do not have "Show more..." button, so we can test that the "Show more..." button is not visible for short reviews
  test("short reviews do not have 'Show more...' button", async () => {
    for (const review of shortReviews) {
      const reviewCard = homePage.reviewCardByRestaurant(
        review.restaurant,
        review.author,
      );
      await expect(
        homePage.reviewCardButton(reviewCard, "Show more..."),
      ).toHaveCount(0);
    }
  });

  //test restaurant link navigation:
  //1) locate the card, 2)locate the restaurant name, 3)click it, 4) assert the redirection to the restaurant page

  test("clicking the restaurant name on the review card redirects the user to the restaurant page", async ({
    page,
  }) => {
    for (const review of reviewsOnPageOne) {
      await homePage.navigateToHomePage();
      // await page.goto("/");
      const reviewCard = homePage.reviewCardByRestaurant(
        review.restaurant,
        review.author,
      );
      const restaurantLink = homePage.restaurantLink(
        reviewCard,
        review.restaurant,
      );
      await restaurantLink.click();
      await expect(page).toHaveURL(
        new RegExp(`restaurants/${review.restaurantId}$`),
      );
    }
  });

  //test pagination:
  //1) locate the pagination buttons, check active/disabled btns
  //2) click the "next" button  -> it should open the next reviews page : new reviews are supposed to be visible, old reviews should not be visibile.
  //3) click the "previous" button -> it should open the prev page

  test("pagination buttons: prev and next", async () => {
    let currentPage = 1;
    const assertCurrentPage = async (pageNumber: number): Promise<void> => {
      const pageData = reviewPages.find(
        ({ pageNum }) => pageNum === pageNumber,
      );
      if (!pageData) {
        throw new Error(`No review data for page ${pageNumber}`);
      }
      const pageButton = homePage.paginationNumberedPageButton(pageNumber);
      const reviews = pageData.reviews;

      await expect(pageButton).toHaveAttribute("aria-current", "page");

      await expect(homePage.reviewCards).toHaveCount(reviews.length);

      await assertReviewCardsMatch(reviews);
    };

    await assertCurrentPage(currentPage);

    for (let i = 0; i < reviewPages.length - 1; i++) {
      await homePage.paginationPrevNextButton("Next page").click();
      currentPage += 1;

      await assertCurrentPage(currentPage);
    }

    for (let i = 0; i < reviewPages.length - 1; i++) {
      await homePage.paginationPrevNextButton("Previous page").click();
      currentPage -= 1;

      await assertCurrentPage(currentPage);
    }
  });

  test("when users click the pagination buttons, the correct review pages and reviews should be shown, previusly visible reviews should be hidden", async () => {
    await expect(homePage.paginationNumberedPageButtons).toHaveCount(
      reviewPages.length,
    );

    for (const reviewPage of reviewPages) {
      const pageNum = reviewPage.pageNum;
      const reviews = reviewPage.reviews;
      const pageButton = homePage.paginationNumberedPageButton(pageNum);
      const reviewCards = homePage.reviewCards;
      await expect(
        homePage.paginationNumberedPageButton(pageNum),
      ).toBeVisible();

      await pageButton.click();

      await expect(pageButton).toHaveAttribute("aria-current", "page"); // the page button becomes active when clicked

      await expect(reviewCards).toHaveCount(reviews.length); // the correct number of review cards is displayed on each page

      await assertReviewCardsMatch(reviews);
    }
  });

  test("all images in review cards load successfully", async () => {
    for (const review of reviewsOnPageOne) {
      const reviewCard = homePage.reviewCardByRestaurant(
        review.restaurant,
        review.author,
      );

      const reviewPhotos = homePage.imagesInReviewCard(reviewCard);
      const photoLocators = await reviewPhotos.all();

      await expect(reviewPhotos).toHaveCount(review.photoCount);

      for (const photo of photoLocators) {
        await expect
          .poll(() =>
            photo.evaluate(
              (image: HTMLImageElement) =>
                image.complete && image.naturalWidth > 0,
            ),
          )
          .toBe(true);
      }
    }
  });

  test.describe("reviewPhotoLightbox", () => {
    let selectedReviewCard: Locator;
    let thumbnails: Locator;
    const firstThumbnailPath = "/test-review-photos/review-02c.jpg";
    const secondThumbnailPath = "/test-review-photos/review-02b.jpg";
    const thirdThumbnailPath = "/test-review-photos/review-02a.jpg";

    test.beforeEach(async () => {
      selectedReviewCard = homePage.reviewCardByRestaurant("Chôm Chôm", "Mila");
      thumbnails = homePage.imagesInReviewCard(selectedReviewCard);
    });

    test("clicking a review thumbnail opens the lightbox on the selected photo", async () => {
      const thirdThumbnail = thumbnails.nth(2);

      await expect(thirdThumbnail).toHaveAttribute("src", thirdThumbnailPath);
      await thirdThumbnail.click();
      await expect(homePage.reviewPhotosLightbox).toBeVisible();
      await expect(homePage.activeReviewPhoto).toBeVisible();
      await expect(homePage.activeReviewPhoto).toHaveAttribute(
        "src",
        thirdThumbnailPath,
      );
    });

    test("clicking the next and prev buttons change the active photo", async () => {
      const secondThumbnail = thumbnails.nth(1);
      const prevButton = homePage.lightboxPrevNextButton("Previous");
      const nextButton = homePage.lightboxPrevNextButton("Next");

      await expect(secondThumbnail).toHaveAttribute("src", secondThumbnailPath);
      await secondThumbnail.click();
      await expect(homePage.reviewPhotosLightbox).toBeVisible();
      await expect(homePage.activeReviewPhoto).toBeVisible();
      await expect(homePage.activeReviewPhoto).toHaveAttribute(
        "src",
        secondThumbnailPath,
      );

      await nextButton.click();
      await expect(homePage.activeReviewPhoto).toHaveAttribute(
        "src",
        thirdThumbnailPath,
      );

      await prevButton.click();
      await expect(homePage.activeReviewPhoto).toHaveAttribute(
        "src",
        secondThumbnailPath,
      );
    });

    test("clicking Close closes the review lightbox", async () => {
      const firstThumbnail = thumbnails.first();
      await expect(firstThumbnail).toHaveAttribute("src", firstThumbnailPath);
      await firstThumbnail.click();

      await expect(homePage.reviewPhotosLightbox).toBeVisible();
      await homePage.lightboxToolbarButtons("Close").click();
      await expect(homePage.reviewPhotosLightbox).toBeHidden();
    });
  });

  test("previous page control is unavailable on the first page", async () => {
    const firstPageButton = homePage.paginationNumberedPageButton(1);
    const previousButton = homePage.paginationPrevNextButton("Previous");

    await expect(firstPageButton).toHaveAttribute("aria-current", "page");
    await expect(previousButton).toBeDisabled();
  });
  test("next page control is unavailable on the last page", async () => {
    const lastPageNumber = reviewPages.length;
    const lastPageButton =
      homePage.paginationNumberedPageButton(lastPageNumber);
    const nextButton = homePage.paginationPrevNextButton("Next");
    await lastPageButton.click();
    await expect(lastPageButton).toHaveAttribute("aria-current", "page");
    await expect(nextButton).toBeDisabled();
  });
});
