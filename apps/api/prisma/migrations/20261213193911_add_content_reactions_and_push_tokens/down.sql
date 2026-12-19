-- Rollback for 20261213193911_add_content_reactions_and_push_tokens
DROP TABLE IF EXISTS "push_tokens";
DROP TABLE IF EXISTS "content_post_bookmarks";
DROP TABLE IF EXISTS "content_post_likes";
DROP TYPE IF EXISTS "push_platform";
