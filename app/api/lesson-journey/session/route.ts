import { productionJourneyHttp } from "@/lib/lesson-journey/production-http.server";
export const POST = (req: Request) => productionJourneyHttp(req,"session");
