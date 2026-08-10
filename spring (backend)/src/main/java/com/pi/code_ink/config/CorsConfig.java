package com.pi.code_ink.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import org.springframework.beans.factory.annotation.Value;

import java.nio.file.Path;

/**
 * Configuracao de CORS para permitir que o frontend Angular (http://localhost:4200)
 * consuma a API deste backend durante o desenvolvimento.
 * TODO: ajustar as origens permitidas para o(s) ambiente(s) de producao.
 */
@Configuration
public class CorsConfig {

    @Value("${app.upload.dir:uploads}")
    private String diretorioUploads;

    @Bean
    public WebMvcConfigurer corsConfigurer() {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/api/**")
                        .allowedOrigins("http://localhost:4200")
                        .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                        .allowedHeaders("*");
            }

            @Override
            public void addResourceHandlers(ResourceHandlerRegistry registry) {
                String localizacao = Path.of(diretorioUploads)
                        .toAbsolutePath()
                        .normalize()
                        .toUri()
                        .toString();
                registry.addResourceHandler("/uploads/**")
                        .addResourceLocations(localizacao);
            }
        };
    }
}
