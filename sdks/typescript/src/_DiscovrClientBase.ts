// AUTO-GENERATED — do not edit.
// prettier-ignore

import type {
  AvatarMediaType,
  CreatePageResponse,
  CreateProfileResponse,
  DeleteProfileResponse,
  DemoSessionResponse,
  DeviceCodePollResponse,
  DeviceCodeResponse,
  EpisodeRef,
  FilterSpec,
  GenrePagesResponse,
  GetProfilesResponse,
  GetRowItemsResponse,
  GetRowsResponse,
  GifSearchResponse,
  MediaAssetsResponse,
  MediaResponse,
  Page,
  PlaybackListResponse,
  Profile,
  ProfileImagesResponse,
  ProviderPagesResponse,
  Rating,
  RefreshTokenResponse,
  Row,
  ScrobbleResponse,
  SearchResponse,
  SeasonDetailsResponse,
  SeasonState,
  SessionTokenResponse,
  SignOutResponse,
  SimilarResponse,
  SkipSegmentsResponse,
  SuccessMessage,
  TitleListResponse,
  TitleState
} from './models/index';
import type { _DiscovrAuth } from './auth';
import type { _DiscovrCache } from './_DiscovrCache';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export abstract class _DiscovrClientBase {
  protected abstract readonly _auth: _DiscovrAuth;
  protected abstract readonly _cache: _DiscovrCache;

  // ── Identity tier — refresh token bearer (/profiles, /auth/sessions) ────────────────────────────────────

  mintSessionToken(profileId: string, options?: { ttlMs?: number; snapshotId?: string }): Promise<SessionTokenResponse> {
    return this._auth.identityApi().mintSessionToken({ profileId, ttlMs: options?.ttlMs, snapshotId: options?.snapshotId });
  }

  signOutSession(): Promise<SignOutResponse> {
    return this._auth.identityApi().signOutSession();
  }

  listGenrePages(options?: { mediaType?: string; bypassCache?: boolean }): Promise<GenrePagesResponse> {
    return this._cache.wrap(
      "listGenrePages",
      { mediaType: options?.mediaType },
      3600000,
      options?.bypassCache,
      () => this._auth.identityApi().listGenrePages(options?.mediaType as any),
    );
  }

  listProviderPages(options?: { mediaType?: string; limit?: number }): Promise<ProviderPagesResponse> {
    return this._auth.identityApi().listProviderPages(options?.mediaType as any, options?.limit);
  }

  getProfiles(options?: { bypassCache?: boolean }): Promise<GetProfilesResponse> {
    return this._cache.wrap(
      "getProfiles",
      {  },
      undefined,
      options?.bypassCache,
      () => this._auth.identityApi().getProfiles(),
    );
  }

  async createProfile(name: string, avatarUrl: string, options?: { avatarMediaType?: AvatarMediaType }): Promise<CreateProfileResponse> {
    const result = await this._auth.identityApi().createProfile({ name, avatarUrl, avatarMediaType: options?.avatarMediaType });
    this._cache.invalidate(["getProfiles"]);
    return result;
  }

  getProfile(profileId: string, options?: { bypassCache?: boolean }): Promise<Profile> {
    return this._cache.wrap(
      "getProfile",
      { profileId },
      undefined,
      options?.bypassCache,
      () => this._auth.identityApi().getProfile(profileId),
    );
  }

  async updateProfile(profileId: string, options?: { name?: string; avatarUrl?: string; avatarMediaType?: AvatarMediaType }): Promise<Profile> {
    const result = await this._auth.identityApi().updateProfile(profileId, { name: options?.name, avatarUrl: options?.avatarUrl, avatarMediaType: options?.avatarMediaType });
    this._cache.invalidate(["getProfiles","getProfile"]);
    return result;
  }

  async deleteProfile(profileId: string): Promise<DeleteProfileResponse> {
    const result = await this._auth.identityApi().deleteProfile(profileId);
    this._cache.invalidate(["getProfiles","getProfile"]);
    return result;
  }

  // ── Session tier — session token bearer ────────────────────────────────────

  createPage(options?: { pageFilters?: FilterSpec; bypassCache?: boolean }): Promise<CreatePageResponse> {
    return this._cache.wrap(
      "createPage",
      { pageFilters: options?.pageFilters },
      undefined,
      options?.bypassCache,
      () => this._auth.sessionApi().createPage({ pageFilters: options?.pageFilters }),
      true,
    );
  }

  getPage(pageId: string, options?: { bypassCache?: boolean }): Promise<Page> {
    return this._cache.wrap(
      "getPage",
      { pageId },
      undefined,
      options?.bypassCache,
      () => this._auth.sessionApi().getPage(pageId),
      true,
    );
  }

  getRows(pageId: string, options?: { nextPageToken?: string; limit?: number; bypassCache?: boolean }): Promise<GetRowsResponse> {
    return this._cache.wrap(
      "getRows",
      { pageId, nextPageToken: options?.nextPageToken, limit: options?.limit },
      undefined,
      options?.bypassCache,
      () => this._auth.sessionApi().getRows(pageId, options?.nextPageToken, options?.limit),
      true,
    );
  }

  getRow(pageId: string, rowId: string, options?: { bypassCache?: boolean }): Promise<Row> {
    return this._cache.wrap(
      "getRow",
      { pageId, rowId },
      undefined,
      options?.bypassCache,
      () => this._auth.sessionApi().getRow(pageId, rowId),
      true,
    );
  }

  getRowItems(pageId: string, rowId: string, options?: { nextPageToken?: string; limit?: number; bypassCache?: boolean }): Promise<GetRowItemsResponse> {
    return this._cache.wrap(
      "getRowItems",
      { pageId, rowId, nextPageToken: options?.nextPageToken, limit: options?.limit },
      undefined,
      options?.bypassCache,
      () => this._auth.sessionApi().getRowItems(pageId, rowId, options?.nextPageToken, options?.limit),
      true,
    );
  }

  getTitles(options?: { rating?: Rating; watchlist?: boolean; watched?: boolean; nextPageToken?: string; limit?: number }): Promise<TitleListResponse> {
    return this._auth.sessionApi().getTitles(options?.rating, options?.watchlist, options?.watched, options?.nextPageToken, options?.limit);
  }

  getTitleState(mediaId: string, options?: { providers?: boolean }): Promise<TitleState> {
    return this._auth.sessionApi().getTitleState(mediaId, options?.providers);
  }

  getSeasonState(mediaId: string, seasonNumber: number): Promise<SeasonState> {
    return this._auth.sessionApi().getSeasonState(mediaId, seasonNumber);
  }

  setRating(mediaId: string, value: Rating): Promise<TitleState> {
    return this._auth.sessionApi().setRating(mediaId, { value });
  }

  clearRating(mediaId: string): Promise<TitleState> {
    return this._auth.sessionApi().clearRating(mediaId);
  }

  addToWatchlist(mediaId: string): Promise<TitleState> {
    return this._auth.sessionApi().addToWatchlist(mediaId);
  }

  removeFromWatchlist(mediaId: string): Promise<TitleState> {
    return this._auth.sessionApi().removeFromWatchlist(mediaId);
  }

  markWatched(mediaId: string, options?: { season?: number; episode?: number }): Promise<TitleState> {
    return this._auth.sessionApi().markWatched(mediaId, options?.season, options?.episode);
  }

  markUnwatched(mediaId: string, options?: { season?: number; episode?: number }): Promise<TitleState> {
    return this._auth.sessionApi().markUnwatched(mediaId, options?.season, options?.episode);
  }

  getPlaybackItems(options?: { nextPageToken?: string; limit?: number }): Promise<PlaybackListResponse> {
    return this._auth.sessionApi().getPlaybackItems(options?.nextPageToken, options?.limit);
  }

  deletePlaybackItem(mediaId: string): Promise<SuccessMessage> {
    return this._auth.sessionApi().deletePlaybackItem(mediaId);
  }

  scrobble(mediaId: string, progress: number, options?: { tv?: EpisodeRef }): Promise<ScrobbleResponse> {
    return this._auth.sessionApi().scrobble(mediaId, { progress, tv: options?.tv });
  }

  importHistory(mediaId: string, imported: string, options?: { updatedAt?: Date; season?: number; episode?: number }): Promise<TitleState> {
    return this._auth.sessionApi().importHistory({ mediaId, imported, updatedAt: options?.updatedAt, season: options?.season, episode: options?.episode });
  }

  getMedia(mediaId: string, options?: { bypassCache?: boolean }): Promise<MediaResponse> {
    return this._cache.wrap(
      "getMedia",
      { mediaId },
      undefined,
      options?.bypassCache,
      () => this._auth.sessionApi().getMedia(mediaId),
      true,
    );
  }

  getMediaAssets(mediaId: string, options?: { bypassCache?: boolean }): Promise<MediaAssetsResponse> {
    return this._cache.wrap(
      "getMediaAssets",
      { mediaId },
      undefined,
      options?.bypassCache,
      () => this._auth.sessionApi().getMediaAssets(mediaId),
      true,
    );
  }

  getMediaSegments(mediaId: string, options?: { season?: number; episode?: number; durationMs?: number; bypassCache?: boolean }): Promise<SkipSegmentsResponse> {
    return this._cache.wrap(
      "getMediaSegments",
      { mediaId, season: options?.season, episode: options?.episode, durationMs: options?.durationMs },
      undefined,
      options?.bypassCache,
      () => this._auth.sessionApi().getMediaSegments(mediaId, options?.season, options?.episode, options?.durationMs),
      true,
    );
  }

  getSeasonDetails(mediaId: string, seasonNumber: number, options?: { language?: string; bypassCache?: boolean }): Promise<SeasonDetailsResponse> {
    return this._cache.wrap(
      "getSeasonDetails",
      { mediaId, seasonNumber, language: options?.language },
      undefined,
      options?.bypassCache,
      () => this._auth.sessionApi().getSeasonDetails(mediaId, seasonNumber, options?.language),
      true,
    );
  }

  getSimilarRecommendations(mediaId: string, options?: { language?: string; page?: number; bypassCache?: boolean }): Promise<SimilarResponse> {
    return this._cache.wrap(
      "getSimilarRecommendations",
      { mediaId, language: options?.language, page: options?.page },
      3600000,
      options?.bypassCache,
      () => this._auth.sessionApi().getSimilarRecommendations(mediaId, options?.language, options?.page),
      true,
    );
  }

  searchMedia(options?: { query?: string; q?: string; page?: number; bypassCache?: boolean }): Promise<SearchResponse> {
    return this._cache.wrap(
      "searchMedia",
      { query: options?.query, q: options?.q, page: options?.page },
      3600000,
      options?.bypassCache,
      () => this._auth.sessionApi().searchMedia(options?.query, options?.q, options?.page),
      true,
    );
  }

  // ── Public endpoints — no bearer required ────────────────────────────────────

  requestDeviceCode(clientID: string, options?: { demo?: boolean; size?: number; format?: string }): Promise<DeviceCodeResponse> {
    return this._auth.publicApi().requestDeviceCode({ clientID, demo: options?.demo }, options?.size, options?.format as any);
  }

  pollDeviceCode(deviceCode: string, options?: { deviceId?: string }): Promise<DeviceCodePollResponse> {
    return this._auth.publicApi().pollDeviceCode(deviceCode, { deviceId: options?.deviceId });
  }

  authorizeClientWeb(clientID: string, state: string, codeChallenge: string, codeChallengeMethod: string, options?: { redirectURL?: string; platform?: string; openerOrigin?: string; demo?: boolean }): Promise<void> {
    return this._auth.publicApi().authorizeClientWeb(clientID, state, codeChallenge, codeChallengeMethod as any, options?.redirectURL, options?.platform as any, options?.openerOrigin, options?.demo);
  }

  exchangeWebAuthCode(clientID: string, code: string, codeVerifier: string, options?: { deviceId?: string }): Promise<RefreshTokenResponse> {
    return this._auth.publicApi().exchangeWebAuthCode({ clientID, code, codeVerifier, deviceId: options?.deviceId });
  }

  startDemoSession(clientId: string, options?: { ttlMs?: number }): Promise<DemoSessionResponse> {
    return this._auth.publicApi().startDemoSession({ clientId, ttlMs: options?.ttlMs });
  }

  getProfileImages(options?: { limit?: number; pageToken?: string; bypassCache?: boolean }): Promise<ProfileImagesResponse> {
    return this._cache.wrap(
      "getProfileImages",
      { limit: options?.limit, pageToken: options?.pageToken },
      undefined,
      options?.bypassCache,
      () => this._auth.publicApi().getProfileImages(options?.limit, options?.pageToken),
    );
  }

  searchGifs(q: string, options?: { limit?: number; pos?: string; contentfilter?: string; country?: string; locale?: string; bypassCache?: boolean }): Promise<GifSearchResponse> {
    return this._cache.wrap(
      "searchGifs",
      { q, limit: options?.limit, pos: options?.pos, contentfilter: options?.contentfilter, country: options?.country, locale: options?.locale },
      3600000,
      options?.bypassCache,
      () => this._auth.publicApi().searchGifs(q, options?.limit, options?.pos, options?.contentfilter as any, options?.country, options?.locale),
    );
  }

}