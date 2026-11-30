import {FC} from "react";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {routes} from "../../utils/constants";
import {TitleHeader} from "../../components/about/TitleHeader.tsx";
import {Button} from "../../components/reusable/Button.tsx";
import errorGraphics from "../../utils/icons/error/errorGraphics.svg";

export const NotFoundErrorPage: FC = () => {
    const {t} = useTranslation();

    return (
        <div
            className="tw-bg-cover tw-bg-center tw-bg-no-repeat tw-w-full tw-min-h-[calc(100svh-8rem)] tw-flex tw-flex-col tw-justify-center tw-items-center tw-text-center tw-px-4 tw-overflow-hidden"
            style={{ backgroundImage: `url(${errorGraphics})` }}
        >
            <div className="tw-w-full tw-max-w-3xl tw-py-12">
                <div className="tw-font-semibold tw-text-white tw-text-xs md:tw-text-base tw-tracking-[0.3em] tw-uppercase tw-mb-2 md:tw-mb-4">
                    {t("ERROR")}
                </div>
                <div className="tw-font-thin tw-text-secondary tw-text-[clamp(8rem,28vw,16rem)] tw-leading-none tw-mb-6">
                    404
                </div>
                <h5 className="tw-font-light md:tw-text-2xl tw-text-white tw-mb-3">
                    {t("Page Not Found")}
                </h5>
                <p className="tw-text-sm md:tw-text-base tw-text-gray-300 tw-mb-8 tw-max-w-md tw-mx-auto">
                    {t("The page you are looking for does not exist. Or it was moved.")}
                </p>
                <Button type={"link"} to={routes.home}>{t("Back to home")}</Button>
            </div>
        </div>
    );
};
