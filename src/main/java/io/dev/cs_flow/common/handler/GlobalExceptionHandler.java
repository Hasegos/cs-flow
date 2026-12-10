package io.dev.cs_flow.common.handler;

import io.dev.cs_flow.common.exception.NotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpMediaTypeNotAcceptableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/**
 * 애플리케이션 전역 예외를 처리하는 핸들러.
 * <p>
 * 예외 종류에 따라 로그 레벨을 구분하여 기록하고,
 * 사용자에게는 단일 에러 페이지({@code error.html})를 렌더링한다.
 * 에러 페이지도 실제 상태 코드(400/404/405/500)로 응답해 검색엔진이 정상 페이지로 색인하지 않게 한다.
 * 요청 · 응답 형식이 맞지 않는 경우(415/406)는 에러 페이지 없이 상태 코드만 돌려준다.
 * </p>
 */
@Slf4j
@ControllerAdvice
public class GlobalExceptionHandler {

    /**
     * 요청이 브라우저에서 발생한 것인지 판별한다.
     * <p>
     * {@code Accept} 헤더에 {@code text/html}이 포함된 경우 브라우저 요청으로 간주한다.
     * REST 클라이언트나 API 호출은 보통 해당 헤더를 포함하지 않으므로 이를 기준으로 구분한다.
     * </p>
     *
     * @param request 현재 HTTP 요청
     * @return 브라우저 요청이면 {@code true}, 아니면 {@code false}
     */
    private boolean isBrowserRequest(HttpServletRequest request){
        String accept = request.getHeader("Accept");
        return accept != null && accept.contains("text/html");
    }

    /**
     * 매핑도 정적 파일도 없는 주소 요청을 처리한다. (404)
     * <p>
     * 없는 과목 경로, favicon.ico · chrome devtools 같은 브라우저 자동 요청이 여기로 온다.
     * 브라우저 요청이면 {@code warn} 으로 남기고 에러 페이지를 렌더링하고,
     * 그 밖의 요청은 로그 없이 {@code 404 Not Found} 응답을 반환한다.
     * </p>
     *
     * @param e       발생한 NoResourceFoundException
     * @param request 현재 HTTP 요청
     * @return 브라우저 요청 시 에러 페이지 뷰 이름, API 요청 시 404 ResponseEntity
     */
    @ExceptionHandler(NoResourceFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public Object handleNoResourceFound(NoResourceFoundException e,
                                                      HttpServletRequest request){
        if (isBrowserRequest(request)) {
            log.warn("[404] URI: {}", request.getRequestURI());
            return "error/error";
        }
        return ResponseEntity.notFound().build();
    }

    /**
     * 리소스를 찾을 수 없을 때 발생하는 예외를 처리한다. (404)
     * <p>
     * 잘못된 URL 접근 등 클라이언트 요청 오류이므로 {@code warn} 레벨로 기록한다.
     * </p>
     *
     * @param e     발생한 NotFoundException
     * @param model 에러 메시지를 뷰에 전달하기 위한 모델
     * @return 에러 페이지 뷰 이름
     */
    @ExceptionHandler(NotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public String handleNotFoundException(NotFoundException e, Model model){
        log.warn("[404] NotFoundException 발생: {}", e.getMessage());
        model.addAttribute("message", "찾을 수 없는 페이지입니다");
        return "error/error";
    }

    /**
     * 클라이언트가 잘못 보낸 요청을 처리한다. (400)
     * <p>
     * 파라미터 타입 불일치(예: {@code page=abc}), 필수 파라미터 누락, 잘못된 JSON 본문.
     * 서버 오류가 아니므로 {@code warn} 레벨로 기록한다.
     * </p>
     *
     * @param e       발생한 예외
     * @param request 현재 HTTP 요청
     * @param model   에러 메시지를 뷰에 전달하기 위한 모델
     * @return 브라우저 요청 시 에러 페이지 뷰 이름, API 요청 시 400 ResponseEntity
     */
    @ExceptionHandler({
            MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class,
            HttpMessageNotReadableException.class
    })
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Object handleBadRequest(Exception e, HttpServletRequest request, Model model){
        log.warn("[400] 잘못된 요청 - URI: {}, {}", request.getRequestURI(), e.getClass().getSimpleName());
        if (isBrowserRequest(request)) {
            model.addAttribute("message", "잘못된 요청입니다");
            return "error/error";
        }
        return ResponseEntity.badRequest().build();
    }

    /**
     * 지원하지 않는 HTTP 메서드 요청을 처리한다. (405)
     *
     * @param e       발생한 HttpRequestMethodNotSupportedException
     * @param request 현재 HTTP 요청
     * @param model   에러 메시지를 뷰에 전달하기 위한 모델
     * @return 브라우저 요청 시 에러 페이지 뷰 이름, API 요청 시 405 ResponseEntity
     */
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    @ResponseStatus(HttpStatus.METHOD_NOT_ALLOWED)
    public Object handleMethodNotSupported(HttpRequestMethodNotSupportedException e,
                                           HttpServletRequest request, Model model){
        log.warn("[405] 지원하지 않는 메서드 - {} {}", request.getMethod(), request.getRequestURI());
        if (isBrowserRequest(request)) {
            model.addAttribute("message", "잘못된 요청입니다");
            return "error/error";
        }
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).build();
    }

    /**
     * 지원하지 않는 Content-Type 요청을 처리한다. (415)
     * <p>
     * JSON API 에 폼이나 텍스트 본문을 보낸 경우다. 서버 오류가 아니므로 {@code warn} 으로만 남긴다.
     * </p>
     *
     * @param e       발생한 HttpMediaTypeNotSupportedException
     * @param request 현재 HTTP 요청
     * @return 415 ResponseEntity
     */
    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<Void> handleMediaTypeNotSupported(HttpMediaTypeNotSupportedException e,
                                                            HttpServletRequest request){
        log.warn("[415] 지원하지 않는 Content-Type - {} {}, {}", request.getMethod(), request.getRequestURI(),
                e.getContentType());
        return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).build();
    }

    /**
     * 응답 형식을 맞출 수 없는 요청을 처리한다. (406)
     * <p>
     * {@code /sitemap.xml} 처럼 형식이 정해진 주소를 {@code Accept: text/html} 만으로 요청한 경우다.
     * 서버 오류가 아니므로 {@code warn} 으로만 남긴다.
     * </p>
     *
     * @param e       발생한 HttpMediaTypeNotAcceptableException
     * @param request 현재 HTTP 요청
     * @return 406 ResponseEntity
     */
    @ExceptionHandler(HttpMediaTypeNotAcceptableException.class)
    public ResponseEntity<Void> handleMediaTypeNotAcceptable(HttpMediaTypeNotAcceptableException e,
                                                             HttpServletRequest request){
        log.warn("[406] 응답 형식을 맞출 수 없음 - {} {}, Accept: {}", request.getMethod(), request.getRequestURI(),
                request.getHeader("Accept"));
        return ResponseEntity.status(HttpStatus.NOT_ACCEPTABLE).build();
    }

    /**
     * 처리되지 않은 모든 예외를 처리한다. (500)
     * <p>
     * 예상치 못한 서버 오류이므로 {@code error} 레벨로 스택 트레이스와 함께 기록한다.
     * </p>
     *
     * @param e     발생한 Exception
     * @param model 에러 메시지를 뷰에 전달하기 위한 모델
     * @return 에러 페이지 뷰 이름
     */
    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public String handleException(Exception e, Model model){
        log.error("[500] 예상치 못한 예외 발생: {}", e.getMessage(), e);
        model.addAttribute("message", "서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
        return "error/error";
    }
}