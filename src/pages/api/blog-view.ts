import type { APIRoute } from 'astro';
import { recordBlogView } from '../../server/blogViews';

export const POST: APIRoute = ({ request }) => recordBlogView(request);
