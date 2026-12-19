(function () {
  "use strict";

  const storageKey = "eh-property-reviews";
  const sampleComments = [
    "The home felt bright and well planned. The nearby shops and daily essentials are convenient.",
    "A comfortable location with good access to the neighbourhood. The listing details were helpful.",
    "Spacious rooms and a pleasant area. Overall, a promising home for a family."
  ];
  const sampleNames = ["Sample Reviewer A", "Sample Reviewer B", "Sample Reviewer C"];
  let visibleCount = 3;

  function readAll() {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (!saved) return {};
      const parsed = JSON.parse(saved);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      console.error("Could not read property reviews from local storage.", error);
      return {};
    }
  }

  function writeAll(reviews) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(reviews));
      return true;
    } catch (error) {
      console.error("Could not save property review in local storage.", error);
      return false;
    }
  }

  function createSamples(home, index) {
    const ratings = index % 4 === 0 ? [5, 5, 4] : index % 4 === 1 ? [5, 4, 4] : index % 4 === 2 ? [5, 4, 3] : [5, 4, 5];
    return ratings.map((rating, reviewIndex) => {
      const date = new Date();
      date.setDate(date.getDate() - (18 - reviewIndex * 7));
      return {
        id: `sample-${home.id}-${reviewIndex + 1}`,
        name: sampleNames[reviewIndex],
        rating,
        comment: `${sampleComments[reviewIndex]} (${home.location}, ${home.city}.)`,
        date: date.toISOString(),
        sample: true
      };
    });
  }

  function seedSamples() {
    const data = window.HousingData;
    if (!data) return;
    const allReviews = readAll();
    let changed = false;
    // Seed each listing once so new visitor reviews remain intact between page loads.
    data.homes.concat(data.storage.read("eh-listings", [])).forEach((home, index) => {
      if (!Array.isArray(allReviews[home.id])) {
        allReviews[home.id] = createSamples(home, index);
        changed = true;
      }
    });
    if (changed) writeAll(allReviews);
  }

  function getReviews(propertyId) {
    const reviews = readAll()[propertyId];
    return Array.isArray(reviews) ? reviews.slice() : [];
  }

  function getSummary(propertyId) {
    const reviews = getReviews(propertyId);
    const counts = [0, 0, 0, 0, 0, 0];
    let total = 0;
    reviews.forEach((review) => {
      const rating = Number(review.rating);
      if (Number.isInteger(rating) && rating >= 1 && rating <= 5) {
        total += rating;
        counts[rating] += 1;
      }
    });
    return { average: reviews.length ? total / reviews.length : 0, count: reviews.length, counts };
  }

  function makeStars(rating, className) {
    const stars = document.createElement("span");
    stars.className = className || "review-stars";
    stars.setAttribute("aria-label", `${rating} out of 5 stars`);
    stars.textContent = `${"★".repeat(rating)}${"☆".repeat(5 - rating)}`;
    return stars;
  }

  function renderSummary(summary) {
    const summaryNode = document.getElementById("review-summary");
    if (!summaryNode) return;
    summaryNode.replaceChildren();

    const score = document.createElement("div");
    score.className = "review-score";
    const average = document.createElement("strong");
    average.textContent = summary.average ? summary.average.toFixed(1) : "0.0";
    const outOf = document.createElement("span");
    outOf.textContent = " / 5";
    score.append(average, outOf, makeStars(Math.round(summary.average), "review-stars"));
    const count = document.createElement("p");
    count.textContent = `${summary.count} ${summary.count === 1 ? "review" : "reviews"}`;
    score.append(count);

    const breakdown = document.createElement("div");
    breakdown.className = "rating-breakdown";
    for (let rating = 5; rating >= 1; rating -= 1) {
      const row = document.createElement("div");
      row.className = "rating-row";
      const label = document.createElement("span");
      label.textContent = `${rating} stars`;
      const track = document.createElement("div");
      track.className = "rating-track";
      track.setAttribute("role", "progressbar");
      track.setAttribute("aria-label", `${rating} star reviews`);
      track.setAttribute("aria-valuemin", "0");
      track.setAttribute("aria-valuemax", String(summary.count));
      track.setAttribute("aria-valuenow", String(summary.counts[rating]));
      const fill = document.createElement("span");
      fill.style.width = `${summary.count ? (summary.counts[rating] / summary.count) * 100 : 0}%`;
      track.append(fill);
      const total = document.createElement("span");
      total.textContent = String(summary.counts[rating]);
      row.append(label, track, total);
      breakdown.append(row);
    }
    summaryNode.append(score, breakdown);
  }

  function renderReviewList(propertyId, sortOrder) {
    const list = document.getElementById("review-list");
    const moreButton = document.getElementById("show-more-reviews");
    if (!list || !moreButton) return;

    const reviews = getReviews(propertyId);
    reviews.sort((first, second) => {
      if (sortOrder === "highest") return Number(second.rating) - Number(first.rating) || new Date(second.date) - new Date(first.date);
      if (sortOrder === "lowest") return Number(first.rating) - Number(second.rating) || new Date(second.date) - new Date(first.date);
      return new Date(second.date) - new Date(first.date);
    });

    const visibleReviews = reviews.slice(0, visibleCount);
    list.replaceChildren(...visibleReviews.map((review) => {
      const card = document.createElement("article");
      card.className = "review-card";
      const avatar = document.createElement("span");
      avatar.className = "review-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.textContent = review.name.trim().charAt(0).toUpperCase();
      const content = document.createElement("div");
      content.className = "review-content";
      const heading = document.createElement("div");
      heading.className = "review-card-heading";
      const name = document.createElement("strong");
      name.textContent = review.name;
      const date = document.createElement("time");
      const parsedDate = new Date(review.date);
      date.dateTime = Number.isNaN(parsedDate.getTime()) ? "" : parsedDate.toISOString();
      date.textContent = Number.isNaN(parsedDate.getTime()) ? "Date unavailable" : parsedDate.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
      heading.append(name, date);
      const stars = makeStars(Number(review.rating), "review-stars");
      const comment = document.createElement("p");
      comment.textContent = review.comment;
      content.append(heading, stars, comment);
      card.append(avatar, content);
      return card;
    }));
    moreButton.hidden = false;
    moreButton.disabled = visibleCount >= reviews.length;
  }

  function render(propertyId) {
    const section = document.getElementById("property-reviews");
    if (!section) return;
    const home = window.HousingData && window.HousingData.homes.concat(
      window.HousingData.storage.read("eh-listings", [])
    ).find((item) => item.id === propertyId);
    if (!home) {
      section.replaceChildren();
      section.hidden = true;
      return;
    }
    section.hidden = false;
    section.innerHTML = `
      <div class="reviews-heading">
        <div>
          <p class="eyebrow eyebrow-dark">WHAT PEOPLE THINK</p>
          <h2 id="reviews-title">Reviews &amp; Ratings</h2>
        </div>
        <label class="review-sort">Sort by
          <select id="review-sort" aria-label="Sort reviews">
            <option value="newest">Newest</option>
            <option value="highest">Highest rated</option>
            <option value="lowest">Lowest rated</option>
          </select>
        </label>
      </div>
      <div class="review-summary-panel" id="review-summary" aria-live="polite"></div>
      <div class="reviews-layout">
        <div class="review-list-column">
          <div class="review-list" id="review-list" aria-live="polite"></div>
          <button class="btn btn-secondary show-more-reviews" id="show-more-reviews" type="button">Show more</button>
        </div>
        <form class="review-form" id="write-review-form" novalidate>
          <h3>Write a Review</h3>
          <label class="form-field" for="review-name">Your name
            <input id="review-name" name="name" type="text" maxlength="60" autocomplete="name" required>
          </label>
          <fieldset class="rating-fieldset">
            <legend>Your rating</legend>
            <div class="interactive-stars" role="group" aria-label="Choose a rating from 1 to 5 stars">
              ${[1, 2, 3, 4, 5].map((rating) => `<button type="button" class="rating-star" data-rating="${rating}" aria-label="${rating} star${rating === 1 ? "" : "s"}" aria-pressed="false">☆</button>`).join("")}
            </div>
          </fieldset>
          <label class="form-field" for="review-comment">Your review
            <textarea id="review-comment" name="comment" rows="4" maxlength="1000" required></textarea>
          </label>
          <p class="review-form-status" id="review-form-status" role="status" aria-live="polite"></p>
          <button class="btn" type="submit">Submit review</button>
          <small>Sample demonstration reviews; user reviews are saved only in this browser.</small>
        </form>
      </div>`;

    const sortSelect = document.getElementById("review-sort");
    const renderCurrent = () => {
      renderSummary(getSummary(propertyId));
      renderReviewList(propertyId, sortSelect.value);
    };
    sortSelect.addEventListener("change", renderCurrent);
    document.getElementById("show-more-reviews").addEventListener("click", () => {
      visibleCount += 3;
      renderReviewList(propertyId, sortSelect.value);
    });

    let selectedRating = 0;
    const ratingButtons = Array.from(section.querySelectorAll(".rating-star"));
    function updateStarSelection() {
      ratingButtons.forEach((button) => {
        const rating = Number(button.dataset.rating);
        button.textContent = rating <= selectedRating ? "★" : "☆";
        button.setAttribute("aria-pressed", String(rating === selectedRating));
      });
    }
    ratingButtons.forEach((button) => {
      button.addEventListener("click", () => {
        selectedRating = Number(button.dataset.rating);
        updateStarSelection();
      });
    });

    const form = document.getElementById("write-review-form");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = document.getElementById("review-name").value.trim();
      const comment = document.getElementById("review-comment").value.trim();
      const status = document.getElementById("review-form-status");
      if (!name || !comment || selectedRating < 1 || selectedRating > 5) {
        status.textContent = "Enter your name and review, then select a rating from 1 to 5 stars.";
        status.className = "review-form-status is-error";
        return;
      }
      const allReviews = readAll();
      const propertyReviews = Array.isArray(allReviews[propertyId]) ? allReviews[propertyId] : [];
      propertyReviews.push({
        id: `review-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name,
        rating: selectedRating,
        comment,
        date: new Date().toISOString(),
        sample: false
      });
      allReviews[propertyId] = propertyReviews;
      if (!writeAll(allReviews)) {
        status.textContent = "Your review could not be saved in this browser. Please check local storage and try again.";
        status.className = "review-form-status is-error";
        return;
      }
      visibleCount = Math.max(visibleCount, 3);
      status.textContent = "Thanks! Your review has been added.";
      status.className = "review-form-status is-success";
      form.reset();
      selectedRating = 0;
      updateStarSelection();
      renderCurrent();
    });
    renderCurrent();
  }

  function renderCurrentProperty() {
    visibleCount = 3;
    render(decodeURIComponent(window.location.hash.slice(1)));
  }

  seedSamples();
  window.HousingReviews = { getReviews, getSummary, render: renderCurrentProperty };
  window.addEventListener("housing:detailsrendered", renderCurrentProperty);
  window.addEventListener("hashchange", renderCurrentProperty);
  renderCurrentProperty();
})();
